// -----------------------------------------------------------------------------
// These components are generic over T on purpose: they must not assume the
// item shape is a Pexels Photo/Video. The consumer always supplies a
// `getItemKey` function to extract a unique key - that's the only "contract"
// these components have with the data, keeping them fully decoupled from
// media-core and media-react (per the task's independence requirement).
// -----------------------------------------------------------------------------

export type GetItemKey<T> = (item: T, index: number) => string;
