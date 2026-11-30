// refresh-theme.mjs: copy the community themes of a design system build into the site, and write the scoped copies.
// Run it after a release of the design system package. Nothing else writes assets/ds/payara*.css.
//
//   node scripts/refresh-theme.mjs <folder of the unpacked package> [note]
//
// The site keeps copies of the theme files in assets/ds/ (head-assets.html and theme.html wrap
// them in the ds layer). This writes all seven from <design-system folder>/dist/css, so no copy is made by hand:
//   payaraCommunityLight.css, payaraCommunityLight_mobile.css, payaraCommunityDark.css, payaraCommunityDark_mobile.css   as built
//   payaraCommunityLight.scoped.css          the light theme under .theme-payaraCommunityLight
//   payaraCommunityLight_mobile.scoped.css   its phone values under the same class
//   payaraCommunityDark.scoped.css           the declarations of the dark theme that differ from the light one, under
//                                            .theme-payaraCommunityDark
// note is a line for the header of the scoped files, such as the branch the build comes from.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [from, note = ''] = process.argv.slice(2);
if (!from) {
  console.error('usage: node scripts/refresh-theme.mjs <folder of the unpacked package> [note]');
  process.exit(2);
}
const dist = join(resolve(from), 'dist', 'css');
const out = join(fileURLToPath(new URL('..', import.meta.url)), 'assets', 'ds');
const version = JSON.parse(readFileSync(join(resolve(from), 'package.json'), 'utf8')).version;
const read = (name) => readFileSync(join(dist, name), 'utf8');
// the declarations of a built stylesheet, { '--name': value }, one per line as the build writes them
const declared = (css) =>
  Object.fromEntries([...css.matchAll(/^\s*(--[\w-]+)\s*:\s*(.*?)\s*;\s*$/gm)].map((m) => [m[1], m[2]]));
const source = `Source: @payara/payara-design-system ${version}${note ? `, ${note}` : ''}`;

// The licence of the theme files, the first lines of every copy. The owner of the design system set it for the copies
// the site carries: the licence of Payara Server, and the holder of the rights.
const LICENCE = `/*
 * Copyright (c) ${new Date().getFullYear()} Azul Systems, Inc. All rights reserved.
 *
 * This file is part of the Payara design system themes. The contents of this file are subject to the terms of either
 * the Common Development and Distribution License 1.1 ("CDDL") or the GNU General Public License Version 2 only
 * ("GPL") with the Classpath Exception. You may not use this file except in compliance with one of them.
 * The names and logos of Payara and Azul are trademarks and are not licensed by this notice.
 *
 * SPDX-License-Identifier: CDDL-1.1 OR GPL-2.0-only WITH Classpath-exception-2.0
 */
`;
const write = (name, css) => writeFileSync(join(out, name), LICENCE + css);

for (const name of ['payaraCommunityLight', 'payaraCommunityLight_mobile', 'payaraCommunityDark', 'payaraCommunityDark_mobile'])
  write(`${name}.css`, read(`${name}.css`));

const scoped = (css, cls) => css.replace(/:root\s*\{/, `.${cls} {`);
write(
  'payaraCommunityLight.scoped.css',
  `/**\n * Scoped copy of the payaraCommunityLight theme, for the dark blocks of the site (the footer and the dark sections).\n * ${source}, dist/css/payaraCommunityLight.css with the selector \`:root\` written as\n * \`.theme-payaraCommunityLight\`. It gives an element the light values of every token whatever the page mode is.\n * Written by scripts/refresh-theme.mjs. Do not edit by hand.\n */\n\n${scoped(read('payaraCommunityLight.css'), 'theme-payaraCommunityLight')}`,
);
write(
  'payaraCommunityLight_mobile.scoped.css',
  `/**\n * Scoped copy of the payaraCommunityLight_mobile theme (the phone values), for the dark blocks of the site.\n * ${source}, dist/css/payaraCommunityLight_mobile.css with the selector \`:root\` written as\n * \`.theme-payaraCommunityLight\`. head-assets.html wraps it in \`@media (width < 48rem)\`.\n * Written by scripts/refresh-theme.mjs. Do not edit by hand.\n */\n\n${scoped(read('payaraCommunityLight_mobile.css'), 'theme-payaraCommunityLight')}`,
);
const light = declared(read('payaraCommunityLight.css'));
const dark = declared(read('payaraCommunityDark.css'));
const differ = Object.entries(dark).filter(([name, value]) => light[name] !== value);
write(
  'payaraCommunityDark.scoped.css',
  `/**\n * Scoped copy of the payaraCommunityDark theme, for the blocks that stand on a dark field in both modes.\n * ${source}: the ${differ.length} declarations of dist/css/payaraCommunityDark.css that differ from\n * payaraCommunityLight.css, under \`.theme-payaraCommunityDark\`.\n * Written by scripts/refresh-theme.mjs. Do not edit by hand.\n */\n.theme-payaraCommunityDark {\n  color-scheme: dark;\n${differ.map(([name, value]) => `  ${name}: ${value};`).join('\n')}\n}\n`,
);
console.log(`wrote 7 files into ${out} from ${dist} (${version}${note ? `, ${note}` : ''}); the dark scope holds ${differ.length} declarations`);
