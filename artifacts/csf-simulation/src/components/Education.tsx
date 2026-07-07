import { useState } from 'react';

export function Education() {
  const [open, setOpen] = useState(false);
  
  return (
    <div className="flex flex-col bg-sidebar border-t border-border">
      <button 
        className="w-full text-left px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-muted/50 transition-colors outline-none focus:ring-1 focus:ring-primary"
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide' : 'Show'} Theory & Education
      </button>
      {open && (
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-sm text-muted-foreground overflow-y-auto max-h-64 border-t border-border bg-[#090c10]">
          <div>
            <h3 className="font-semibold text-foreground mb-2 text-primary">What is Curve Shortening Flow?</h3>
            <p className="mb-4">Curves evolve so each point moves inward at a speed equal to its curvature. High-curvature (sharp) regions move fast; flat regions barely move.</p>
            
            <h3 className="font-semibold text-foreground mb-2 text-primary">Why do high-curvature regions move faster?</h3>
            <p>The flow equation is dX/dt = κN. Large κ means fast motion. A sharp corner has huge curvature, so it quickly rounds out.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground mb-2 text-primary">Why does every embedded curve become convex?</h3>
            <p className="mb-4">Grayson's Theorem: under CSF, any simple closed curve first becomes convex (all kinks flatten), then shrinks to a point. The flow eliminates non-convex wiggles.</p>
            
            <h3 className="font-semibold text-foreground mb-2 text-primary">Why do curves become circular before shrinking?</h3>
            <p>Huisken's result: the curve approaches a shrinking circle in rescaled coordinates. The isoperimetric ratio L²/A approaches 4π as the curve collapses.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground mb-2 text-primary">CSF vs Mean Curvature Flow</h3>
            <p className="mb-4">CSF is the 1D analogue: curves in the plane. MCF is the 2D analogue: surfaces in 3D space. Both shrink embedded manifolds to round points.</p>
            
            <h3 className="font-semibold text-foreground mb-2 text-primary">Relationship to Ricci Flow</h3>
            <p>Ricci Flow, used by Perelman to prove the Poincaré Conjecture, evolves the metric of a Riemannian manifold by its Ricci curvature. CSF is a lower-dimensional cousin that gives geometric intuition.</p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground mb-2 text-primary">Why Ricci Flow acts on metrics</h3>
            <p className="mb-4">CSF moves points in space. Ricci Flow deforms the metric (the ruler that measures distances) rather than moving points. This is a more abstract but more powerful idea.</p>
            
            <h3 className="font-semibold text-foreground mb-2 text-primary">CSF as intuition builder for Ricci Flow</h3>
            <p>Just as CSF rounds curves into circles, Ricci Flow rounds 3-manifolds into spheres. Studying CSF is the geometric flow apprenticeship before Ricci Flow.</p>
          </div>
        </div>
      )}
    </div>
  );
}
