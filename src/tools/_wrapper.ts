export async function invoke(fn: (argv: string[]) => Promise<unknown>, argv: string[]): Promise<unknown> {
  return fn(argv);
}
