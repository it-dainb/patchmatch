# AST Representation Guidance

## Purpose
Provide guidance for structure-aware code modeling using AST-centric representations, covering pretraining, generation, retrieval, and robustness considerations derived from recent AST literature (https://arxiv.org/html/2506.00204v1; https://openreview.net/forum?id=TS8PXBN6B6; https://arxiv.org/html/2508.01473v1; https://arxiv.org/html/2502.15202v1; https://aclanthology.org/2025.findings-emnlp.430/; https://arxiv.org/html/2510.16357v1; https://aclanthology.org/2024.acl-long.802/; https://arxiv.org/abs/2411.16993; https://aclanthology.org/2025.naacl-long.407.pdf).

## Flow
Typical workflow: parse source code into AST or AST-derived structures, apply structure-aware pretraining or representation learning, and integrate the structural signal into downstream tasks such as generation, retrieval, or robustness evaluation (https://arxiv.org/html/2506.00204v1; https://openreview.net/forum?id=TS8PXBN6B6; https://arxiv.org/html/2508.01473v1; https://aclanthology.org/2025.findings-emnlp.430/; https://aclanthology.org/2024.acl-long.802/; https://aclanthology.org/2025.naacl-long.407.pdf). Comparative evaluation against non-structural baselines is necessary to validate whether tree-aware modeling yields meaningful gains or exposes limitations (https://arxiv.org/abs/2411.16993).

## Data
AST-aware modeling commonly relies on parsed trees or tree-aligned spans, with datasets and schemas that normalize syntax across languages to improve transferability (https://arxiv.org/html/2510.16357v1; https://aclanthology.org/2024.acl-long.802/). Structural chunking and AST-guided segmentations are used to create retrieval or RAG-friendly units aligned with syntax boundaries (https://aclanthology.org/2025.findings-emnlp.430/). Diff-style or transformation-aware data is used for structure-guided generation, emphasizing node-level edits rather than purely token-level sequences (https://arxiv.org/html/2508.01473v1).

## Style / UI
### Not observed
- No UI or presentation conventions are captured in the AST literature inventory used for this analysis (references/analysis/external-survey.md:15-27).

## Class / Function Structure
### Not observed
- No repository-local class or function responsibilities are documented for AST representation guidance in the local survey scope (references/analysis/external-survey.md:15-27).

## File Structure
### Not observed
- The external AST survey does not provide repository file-structure guidance; no local structure-specific evidence is listed for this topic (references/analysis/external-survey.md:15-27).

## Strengths
Structure-aware pretraining and tree-regularized methods can encode syntactic constraints, which supports improved generation, retrieval, and robustness in multiple code tasks (https://openreview.net/forum?id=TS8PXBN6B6; https://aclanthology.org/2024.acl-long.802/; https://aclanthology.org/2025.naacl-long.407.pdf). AST-guided chunking and graph-augmented retrieval can better align semantic code search with syntax-aware units (https://aclanthology.org/2025.findings-emnlp.430/; https://arxiv.org/html/2502.15202v1).

## Weaknesses
Tree-structured modeling can be ineffective for certain syntactic constituency objectives, indicating that not all tree-aware inductive biases lead to improvements over strong sequence baselines (https://arxiv.org/abs/2411.16993). AST-driven methods may add parsing or schema complexity that must be justified by measurable gains in downstream performance (https://arxiv.org/html/2510.16357v1).

## Capacity
AST-centric systems introduce additional constraints such as parsing quality, schema alignment across languages, and latency from tree construction; scaling to multi-language settings depends on the availability of robust parsers and unified schemas (https://arxiv.org/html/2510.16357v1; https://aclanthology.org/2024.acl-long.802/). Structure-aware diffusion or tree-guided generation can expand modeling capacity but may require heavier compute and careful evaluation design (https://arxiv.org/html/2508.01473v1).

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- https://arxiv.org/html/2506.00204v1 (accessed 2026-01-27)
- https://openreview.net/forum?id=TS8PXBN6B6 (accessed 2026-01-27)
- https://arxiv.org/html/2508.01473v1 (accessed 2026-01-27)
- https://arxiv.org/html/2502.15202v1 (accessed 2026-01-27)
- https://aclanthology.org/2025.findings-emnlp.430/ (accessed 2026-01-27)
- https://arxiv.org/html/2510.16357v1 (accessed 2026-01-27)
- https://aclanthology.org/2024.acl-long.802/ (accessed 2026-01-27)
- https://arxiv.org/abs/2411.16993 (accessed 2026-01-27)
- https://aclanthology.org/2025.naacl-long.407.pdf (accessed 2026-01-27)
