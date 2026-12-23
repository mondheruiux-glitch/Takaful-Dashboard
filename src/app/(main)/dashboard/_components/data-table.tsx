"use client";

import type { ReactNode } from "react";

import type { Column, ReactTable, Row, RowData } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Inbox } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DataTableFeatures } from "@/lib/data-table-features";

import { useRowNavigate } from "./row-click";
import { cn } from "@/lib/utils";

const PAGE_SIZES = [10, 20, 50] as const;

type SortState = "asc" | "desc" | false;

const SORT_ICON = { asc: ArrowUp, desc: ArrowDown, none: ArrowUpDown } as const;
const NEXT_SORT_LABEL = { asc: "descending", desc: "unsorted", none: "ascending" } as const;
const ARIA_SORT = { asc: "ascending", desc: "descending", none: undefined } as const;

function sortKey(sorted: SortState) {
  return sorted === false ? "none" : sorted;
}

/** Column header button that cycles sorting and announces the current order. */
export function SortableHeader<T extends RowData>({
  column,
  title,
  align = "left",
}: {
  readonly column: Column<DataTableFeatures, T, unknown>;
  readonly title: string;
  readonly align?: "left" | "right";
}) {
  const sorted = column.getIsSorted();
  const Icon = SORT_ICON[sortKey(sorted)];
  const next = NEXT_SORT_LABEL[sortKey(sorted)];

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("-mx-2 font-medium text-muted-foreground hover:text-foreground", align === "right" && "ml-auto")}
      onClick={column.getToggleSortingHandler()}
      aria-label={`${title}: sort ${next}`}
    >
      {title}
      <Icon aria-hidden="true" className={cn(!sorted && "opacity-50")} />
    </Button>
  );
}

interface DataTableProps<T extends RowData> {
  readonly table: ReactTable<DataTableFeatures, T>;
  /** Visually hidden table caption for screen readers. */
  readonly caption: string;
  /** Card shown per row below `md`. Without it the table scrolls inside its own container. */
  readonly renderMobileRow?: (row: Row<DataTableFeatures, T>) => ReactNode;
  /** When set, clicking anywhere on a row (outside a link, button or form control) opens this URL. */
  readonly getRowHref?: (row: Row<DataTableFeatures, T>) => string | undefined;
  readonly empty: { readonly title: string; readonly description: string; readonly action?: ReactNode };
  readonly itemLabel?: { readonly singular: string; readonly plural: string };
}

export function DataTable<T extends RowData>({
  table,
  caption,
  renderMobileRow,
  getRowHref,
  empty,
  itemLabel = { singular: "row", plural: "rows" },
}: DataTableProps<T>) {
  const rowNavigate = useRowNavigate();
  const rows = table.getRowModel().rows;
  const total = table.getFilteredRowModel().rows.length;
  const { pageIndex, pageSize } = table.state.pagination;
  const pageCount = Math.max(table.getPageCount(), 1);
  const from = total === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min((pageIndex + 1) * pageSize, total);

  if (total === 0) {
    return (
      <Empty className="py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Inbox aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>{empty.title}</EmptyTitle>
          <EmptyDescription>{empty.description}</EmptyDescription>
        </EmptyHeader>
        {empty.action ? <EmptyContent>{empty.action}</EmptyContent> : null}
      </Empty>
    );
  }

  return (
    <div className="flex flex-col">
      {renderMobileRow ? (
        <ul className="divide-y divide-border lg:hidden">
          {rows.map((row) => (
            <li key={row.id} className="px-4 py-3">
              {renderMobileRow(row)}
            </li>
          ))}
        </ul>
      ) : null}

      <div className={cn(renderMobileRow && "hidden lg:block")}>
        <Table className="**:data-[slot=table-cell]:px-4 **:data-[slot=table-head]:px-4">
          <TableCaption className="sr-only">{caption}</TableCaption>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="h-10 font-medium text-muted-foreground text-xs"
                    aria-sort={ARIA_SORT[sortKey(header.column.getIsSorted())]}
                  >
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const href = getRowHref?.(row);
              return (
              <TableRow
                key={row.id}
                data-state={table.state.rowSelection?.[row.id] ? "selected" : undefined}
                className={href ? "cursor-pointer" : undefined}
                onClick={href ? rowNavigate(href) : undefined}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="py-3 align-middle">
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <nav
        aria-label={`${caption} pages`}
        className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-muted-foreground text-sm"
      >
        <p className="tabular-nums" aria-live="polite">
          {from}–{to} of {total} {total === 1 ? itemLabel.singular : itemLabel.plural}
        </p>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <span id="data-table-page-size">Rows</span>
            <Select value={`${pageSize}`} onValueChange={(value) => table.setPageSize(Number(value))}>
              <SelectTrigger size="sm" className="w-18" aria-labelledby="data-table-page-size">
                <SelectValue />
              </SelectTrigger>
              <SelectContent side="top">
                <SelectGroup>
                  {PAGE_SIZES.map((size) => (
                    <SelectItem key={size} value={`${size}`}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <span className="tabular-nums">
            Page {pageIndex + 1} of {pageCount}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-10 md:size-8"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-10 md:size-8"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      </nav>
    </div>
  );
}
