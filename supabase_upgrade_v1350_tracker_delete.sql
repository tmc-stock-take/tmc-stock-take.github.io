-- V1.3.50: enable per-item deletion of the cross-location tracking register.
-- Run once in Supabase SQL Editor ONLY if you use cloud sync.
-- Authenticated users may update the inventory JSON on their OWN batch only.
-- No scans, existing inventory rows, or stock-take batches are deleted.

GRANT UPDATE (inventory) ON TABLE public.stocktake_batches TO authenticated;

DROP POLICY IF EXISTS "stocktake batches update own tracking" ON public.stocktake_batches;
CREATE POLICY "stocktake batches update own tracking"
  ON public.stocktake_batches FOR UPDATE TO authenticated
  USING (owner_id = (select auth.uid()))
  WITH CHECK (owner_id = (select auth.uid()));
