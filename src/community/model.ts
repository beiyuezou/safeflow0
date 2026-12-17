import { z } from 'zod';
export const TYPES = { edge: '边缘坠落风险', blind: '视线遮挡', help: '求助困难', lighting: '照明不足', conflict: '流线冲突', other: '其他空间风险' } as const;
export const LEVELS = ['低', '中', '高', '极高'] as const;
export const submissionSchema = z.object({
 scene_id: z.enum(['wait','board','island','retrofit','entrance','vertical','gates','corridor','tunnel','carinside']),
 x: z.number().finite().min(-200).max(200), z: z.number().finite().min(-200).max(200),
 location: z.string().trim().min(2).max(120),
 observed_at: z.string().datetime().refine(s => Date.parse(s) >= Date.parse('2000-01-01') && Date.parse(s) <= Date.now() + 300000),
 risk_type: z.enum(['edge','blind','help','lighting','conflict','other']), severity: z.number().int().min(1).max(4),
 consent: z.literal(true),
});
export function prepareSubmission(input: unknown) {
 const { consent: _consent, ...row } = submissionSchema.parse(input);
 return { ...row, status: 'pending' as const };
}
