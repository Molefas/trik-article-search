import type { SkillInput, SkillOutput } from './types.js';
declare function invoke(input: SkillInput): Promise<SkillOutput>;
declare const _default: {
    invoke: typeof invoke;
};
export default _default;
