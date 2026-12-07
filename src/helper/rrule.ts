import * as rrulePkg from 'rrule';

// rrule exposes CJS under "main" (Node ESM exposes `.default`) and ESM under "module" (named exports only).
// Use Reflect.get so bundlers like Rollup/Rolldown don't warn on missing static `default` export in ESM.
const { RRuleSet, rrulestr } = (Reflect.get(rrulePkg, 'default') as typeof rrulePkg | undefined) ?? rrulePkg;

export { RRuleSet, rrulestr };
