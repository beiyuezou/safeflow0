# Community risk reports

This host-owned module uses Lovable Cloud; it is deliberately outside the copyable `src/safeflow` simulator. Optional `riskPins` and `onSpacePick` props let other hosts provide their own data without copying Cloud dependencies.

## Moderation / 审核

In Lovable Cloud, open the `risk_reports` table. Review rows whose `status` is `pending`, including the landmark text for personal information. Set `status` to `published` to make a report visible to all visitors, or `rejected` to keep it hidden. This is a project-owner operation; visitors cannot approve, edit or delete reports.

在 Lovable Cloud 的 `risk_reports` 表中审核 `pending` 报告，检查地标说明是否含有个人信息。将状态改为 `published` 后公开，或设为 `rejected` 保持隐藏。访客不能审核、编辑或删除报告。

## Interpretation / 解读

Report severity is subjective. It never enters simulation scoring, the checklist or retrofit calculations. Coordinates locate an analogous point in a simulated scene, not a measured real-station map. The landmark field identifies the reported station. User text is displayed as written, not automatically translated.

风险程度是用户主观判断，不影响模拟评分、检查表或改造计算。坐标只定位模拟场景中的对应位置，不代表真实车站测绘；车站由地标说明识别。用户填写的文字按原文展示，不自动翻译。

## Limits

Public lists and pins show the newest 50 published reports for the active scene. Realtime invalidation continues when the panel closes; a 30-second refresh catches withdrawals/deletions that row-change notifications may not deliver. Submissions have immutable field bounds, timestamp validation and a global 30-per-minute throttle. This is not per-person abuse protection; production-scale crowdsourcing may need additional controls. No passenger photos, contact fields or user profiles are collected.
