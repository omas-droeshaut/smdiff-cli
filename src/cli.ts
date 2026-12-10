import { readSitemap } from './sitemap.ts';
import { diffSitemaps, formatJson, formatText, isChanged, summarize } from './diff.ts';

export type CliOptions = {
  oldPath: string;
  newPath: string;
  json: boolean;
  quiet: boolean;
  failOnChange: boolean;
};

export const USAGE = [
  'Usage: smdiff [options] <old.xml> <new.xml>',
  '',
  'Options:',
  '  --json            print the diff as JSON',
  '  --quiet           print only the summary line',
  '  --fail-on-change  exit 1 when anything changed',
  '  --help            show this message',
].join('\n');

export function parseArgs(argv: string[]): CliOptions | null {
  const positional: string[] = [];
  let json = false;
  let quiet = false;
  let failOnChange = false;
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') return null;
    if (arg === '--json') {
      json = true;
      continue;
    }
    if (arg === '--quiet') {
      quiet = true;
      continue;
    }
    if (arg === '--fail-on-change') {
      failOnChange = true;
      continue;
    }
    if (arg.startsWith('-')) throw new Error(`unknown option: ${arg}`);
    positional.push(arg);
  }
  if (positional.length !== 2) throw new Error('expected exactly two sitemap paths');
  return { oldPath: positional[0], newPath: positional[1], json, quiet, failOnChange };
}

export type Writable = { write: (chunk: string) => void };

export async function run(argv: string[], out: Writable, err: Writable): Promise<number> {
  let options: CliOptions | null;
  try {
    options = parseArgs(argv);
  } catch (error) {
    err.write(`${(error as Error).message}\n\n${USAGE}\n`);
    return 2;
  }
  if (options === null) {
    out.write(`${USAGE}\n`);
    return 0;
  }
  try {
    const before = await readSitemap(options.oldPath);
    const after = await readSitemap(options.newPath);
    const result = diffSitemaps(before, after);
    if (options.json) {
      out.write(`${formatJson(result)}\n`);
    } else if (options.quiet) {
      out.write(`${summarize(result)}\n`);
    } else {
      out.write(`${formatText(result)}\n`);
    }
    return options.failOnChange && isChanged(result) ? 1 : 0;
  } catch (error) {
    err.write(`smdiff: ${(error as Error).message}\n`);
    return 2;
  }
}

export async function main(): Promise<void> {
  process.exitCode = await run(process.argv.slice(2), process.stdout, process.stderr);
}

if (process.argv[1] !== undefined && process.argv[1].endsWith('cli.ts')) {
  void main();
}
