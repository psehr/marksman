import Button from "../ui/Button";
import ActionIcon from "../ui/ActionIcon";

export function PageSelector({
  entriesLength,
  total,
  pageSize,
  selectedPage,
  setSelectedPage,
}: {
  entriesLength: number;
  total?: number;
  pageSize: number;
  selectedPage: number;
  setSelectedPage: (page: number) => void;
}) {
  const hasNextPage =
    total === undefined
      ? entriesLength >= pageSize
      : selectedPage * pageSize < total;

  const totalPages = total === undefined ? null : Math.max(1, Math.ceil(total / pageSize));

  return (
    <nav aria-label="Page navigation" className="mt-auto flex flex-wrap items-center justify-center gap-2 text-xs text-foreground-muted">
      <Button
        size="sm"
        aria-label="Previous page"
        disabled={selectedPage <= 1}
        onClick={() => setSelectedPage(selectedPage - 1)}
      >
        <ActionIcon action="back" />
      </Button>
      <span aria-live="polite">
        Page <span className="font-bold">{selectedPage}</span>
        {totalPages !== null ? <> of <span className="font-bold">{totalPages}</span></> : null}
      </span>
      <Button
        size="sm"
        aria-label="Next page"
        disabled={!hasNextPage}
        onClick={() => setSelectedPage(selectedPage + 1)}
      >
        <ActionIcon action="continue" />
      </Button>
    </nav>
  );
}
