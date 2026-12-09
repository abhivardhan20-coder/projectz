# Interactive conifers

The Pine V1 laboratory donates a contact and wind deformation shader and spring
constants for the existing Conifer R02 models. Height is taken from each actual
model, not the lab's fixed specimen; a phase derived from its geometry replaces
the donor's second bespoke vertex attribute. Only per-live-tree material
uniforms are cloned. Maps and geometry remain on their existing cache leases,
and shallow dormant deformation does not change the authored trunk collider.

Pines respond to local presence and nearby movement with finite crown and
needle displacement. Pointer-driven limb selection, broken-branch physics and
fine per-needle collision are not part of live gameplay.
