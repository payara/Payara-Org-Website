///usr/bin/env jbang "$0" "$@" ; exit $?
//JAVA 21
//DEPS com.fasterxml.jackson.core:jackson-databind:2.18.2
//DEPS org.jsoup:jsoup:1.18.3

// Pulls the Foojay feed of the Payara category and merges it into
// data/foojay.json. The feed only holds the newest 30 posts, so the file is the
// memory: posts already in it are never dropped, only added to.
//
//   jbang scripts/GetFoojayPosts.java            run from the repository root
//   jbang scripts/GetFoojayPosts.java <file>     write to another file
//
// FOOJAY_FEED_FILE reads a saved copy of the feed instead of the network, for
// testing offline.
//
// Runs daily from .github/workflows/foojay-feed.yml.

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.core.util.DefaultIndenter;
import com.fasterxml.jackson.core.util.DefaultPrettyPrinter;
import com.fasterxml.jackson.core.util.Separators;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.ObjectWriter;
import com.fasterxml.jackson.core.type.TypeReference;
import org.jsoup.Jsoup;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.format.DateTimeFormatter;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class GetFoojayPosts {

    record Post(String title, String link, String date, String summary) {}

    static final String FEED = "https://foojay.io/today/category/payara/index.xml";
    static final int MAX_SUMMARY = 300;

    public static void main(String[] args) throws Exception {
        Path file = Path.of(args.length > 0 ? args[0] : "data/foojay.json");
        // Files written before a field was dropped still load.
        ObjectMapper json = new ObjectMapper().configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

        String saved = System.getenv("FOOJAY_FEED_FILE");
        byte[] xml = saved != null
                ? Files.readAllBytes(Path.of(saved))
                : fetch(HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NORMAL).build(), FEED);
        List<Post> fresh = parse(xml);

        List<Post> known = Files.exists(file)
                ? json.readValue(file.toFile(), new TypeReference<List<Post>>() {})
                : List.of();

        Map<String, Post> byLink = new LinkedHashMap<>();
        known.forEach(p -> byLink.put(p.link(), p));
        fresh.forEach(p -> byLink.put(p.link(), p));
        List<Post> merged = new ArrayList<>(byLink.values());
        merged.sort(Comparator.comparing(Post::date).reversed().thenComparing(Post::title));

        // Two-space indent, arrays one item per line, "key": value — the layout the
        // file has always had, so a run that finds nothing new changes nothing.
        DefaultIndenter indent = new DefaultIndenter("  ", "\n");
        DefaultPrettyPrinter printer = new Printer();
        printer.indentObjectsWith(indent);
        printer.indentArraysWith(indent);
        ObjectWriter writer = json.writer(printer);
        Files.writeString(file, writer.writeValueAsString(merged) + "\n");

        System.out.printf("%d in the feed, %d kept (%d new)%n",
                fresh.size(), merged.size(), merged.size() - known.size());
    }

    /** Jackson writes an empty array as "[ ]"; the file has always had "[]". */
    static class Printer extends DefaultPrettyPrinter {
        Printer() {
            super(Separators.createDefaultInstance().withObjectFieldValueSpacing(Separators.Spacing.AFTER));
        }

        Printer(Printer base) {
            super(base);
        }

        @Override
        public DefaultPrettyPrinter createInstance() {
            return new Printer(this);
        }

        @Override
        public void writeEndArray(JsonGenerator g, int nrOfValues) throws IOException {
            if (nrOfValues == 0) {
                g.writeRaw(']');
                _nesting--;
            } else {
                super.writeEndArray(g, nrOfValues);
            }
        }
    }

    static byte[] fetch(HttpClient http, String url) throws Exception {
        HttpResponse<byte[]> res = http.send(HttpRequest.newBuilder(URI.create(url)).build(),
                HttpResponse.BodyHandlers.ofByteArray());
        if (res.statusCode() != 200) {
            throw new IllegalStateException(url + " answered " + res.statusCode());
        }
        return res.body();
    }

    static List<Post> parse(byte[] xml) throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        NodeList items = factory.newDocumentBuilder()
                .parse(new ByteArrayInputStream(xml)).getElementsByTagName("item");

        List<Post> posts = new ArrayList<>();
        for (int i = 0; i < items.getLength(); i++) {
            Element item = (Element) items.item(i);
            String date = ZonedDateTime.parse(text(item, "pubDate"), DateTimeFormatter.RFC_1123_DATE_TIME)
                    .toLocalDate().toString();
            posts.add(new Post(text(item, "title"), text(item, "link"), date, summary(text(item, "description"))));
        }
        return posts;
    }

    /**
     * The feeds put HTML in the description (paragraphs, links, entities), and
     * the blog page prints it as text, so keep only the words, cut at a word
     * boundary.
     */
    static String summary(String html) {
        String text = Jsoup.parse(html).text();
        if (text.length() <= MAX_SUMMARY) {
            return text;
        }
        int cut = text.lastIndexOf(' ', MAX_SUMMARY);
        return text.substring(0, cut > 0 ? cut : MAX_SUMMARY) + "…";
    }

    /** Text of the item's direct child element, or "" when it has none. */
    static String text(Element item, String name) {
        for (Node child = item.getFirstChild(); child != null; child = child.getNextSibling()) {
            if (child instanceof Element e && e.getTagName().equals(name)) {
                return e.getTextContent().trim();
            }
        }
        return "";
    }
}
