"use client";

import { useState } from "react";
import { MoreHorizontal, Pencil } from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import type { Column } from "@/components/ui/data-table";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Price } from "@/components/ui/price";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { RatingStars } from "@/components/ui/rating-stars";
import { Badge } from "@/components/ui/badge";
import { StockBadge, stockLevel } from "@/components/shoe/stock-badge";
import { ColorSwatchPicker } from "@/components/shoe/color-swatch-picker";
import {
  SizeSelector,
  SizeSystemToggle,
  type SizeSystem,
} from "@/components/shoe/size-selector";
import { ExampleRow, SubGroup } from "./section";

/* ── Data table ─────────────────────────────────────────────────────── */

interface VariantRow {
  sku: string;
  product: string;
  color: string;
  size: string;
  price: number;
  stock: number;
  status: "active" | "draft";
}

const variantRows: VariantRow[] = [
  { sku: "RUN-BLK-40", product: "Urban Runner", color: "Black", size: "40", price: 420000, stock: 12, status: "active" },
  { sku: "RUN-BLK-41", product: "Urban Runner", color: "Black", size: "41", price: 420000, stock: 2, status: "active" },
  { sku: "RUN-WHT-40", product: "Urban Runner", color: "White", size: "40", price: 420000, stock: 0, status: "active" },
  { sku: "DRB-TAN-42", product: "Classic Derby", color: "Tan", size: "42", price: 590000, stock: 3, status: "draft" },
  { sku: "DRB-TAN-43", product: "Classic Derby", color: "Tan", size: "43", price: 590000, stock: 7, status: "active" },
];

export function TableDemo() {
  const columns: Column<VariantRow>[] = [
    {
      key: "sku",
      header: "SKU",
      cell: (r) => <span className="font-medium">{r.sku}</span>,
      mobile: (r) => <span className="font-medium">{r.sku}</span>,
    },
    { key: "product", header: "Product", cell: (r) => r.product, mobile: (r) => r.product },
    { key: "color", header: "Color", cell: (r) => r.color, mobile: (r) => r.color },
    { key: "size", header: "Size", cell: (r) => r.size, mobile: (r) => r.size },
    {
      key: "price",
      header: "Price",
      align: "right",
      cell: (r) => <Price price={r.price} size="sm" locale="en" />,
      mobile: (r) => <Price price={r.price} size="sm" locale="en" />,
    },
    {
      key: "stock",
      header: "Stock",
      align: "right",
      cell: (r) => <span className="tabular-nums">{r.stock}</span>,
      mobile: (r) => <StockBadge level={stockLevel(r.stock)} remaining={r.stock} />,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge variant={r.status === "active" ? "success" : "neutral"}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: () => (
        <span className="flex justify-end">
          <Button variant="ghost" size="icon" aria-label="Edit variant">
            <Pencil className="size-4" aria-hidden="true" />
          </Button>
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <SubGroup title="Responsive table (resize to see card collapse < sm)">
        <DataTable
          columns={columns}
          rows={variantRows}
          getRowKey={(r) => r.sku}
          caption="Product variants"
        />
      </SubGroup>
      <SubGroup title="Empty table">
        <DataTable
          columns={columns}
          rows={[]}
          getRowKey={(r) => r.sku}
          caption="Product variants"
          emptyState={
            <EmptyState
              title="No variants yet"
              description="Add color and size variants from the product editor."
              action={<Button variant="outline" size="sm">Add first variant</Button>}
            />
          }
        />
      </SubGroup>
    </div>
  );
}

/* ── Pagination + breadcrumb ───────────────────────────────────────── */

export function NavDemo() {
  const [page, setPage] = useState(4);
  return (
    <div className="flex flex-col gap-8">
      <SubGroup title="Pagination (page 4 of 12)">
        <Pagination page={page} pageCount={12} onPageChange={setPage} label="Catalog pages" />
        <Pagination page={1} pageCount={1} onPageChange={() => {}} label="Single page (hidden)" />
      </SubGroup>
      <SubGroup title="Breadcrumb">
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Men", href: "/men" },
            { label: "Sneakers", href: "/men/sneakers" },
            { label: "Urban Runner" },
          ]}
        />
      </SubGroup>
    </div>
  );
}

/* ── Price / quantity / rating ─────────────────────────────────────── */

export function CommerceDemo() {
  const [qty, setQty] = useState(2);
  const [rating, setRating] = useState(4);
  return (
    <div className="flex flex-col gap-6">
      <ExampleRow label="Price — plain">
        <Price price={420000} />
        <Price price={420000} size="sm" />
        <Price price={420000} size="lg" />
      </ExampleRow>
      <ExampleRow label="Price — discount + Bangla digits">
        <Price price={390000} originalPrice={490000} showPercentOff />
        <Price price={390000} originalPrice={490000} size="lg" showPercentOff />
        <Price price={390000} originalPrice={490000} locale="en" showPercentOff />
      </ExampleRow>
      <ExampleRow label="Quantity stepper">
        <QuantityStepper value={qty} onChange={setQty} label="Urban Runner" min={1} max={10} />
        <QuantityStepper value={1} onChange={() => {}} label="Fixed at min" min={1} max={1} size="sm" />
      </ExampleRow>
      <ExampleRow label="Rating stars (display + interactive)">
        <RatingStars value={4.5} count={128} />
        <RatingStars value={3} size="sm" />
        <RatingStars value={rating} onChange={setRating} label="Rate this shoe" size="md" />
      </ExampleRow>
    </div>
  );
}

/* ── Shoe-specific ─────────────────────────────────────────────────── */

const swatches = [
  { name: "Black", color: "#1a1a1a" },
  { name: "White", color: "#f5f5f0" },
  { name: "Tan", color: "#c19a6b" },
  { name: "Olive", color: "#556b2f" },
  { name: "Crimson", color: "#b01e2e", available: false },
  { name: "Navy", color: "#1f2a44" },
];

const sizesBySystem: Record<SizeSystem, { value: string; status: "available" | "low" | "out" }[]> = {
  UK: [
    { value: "6", status: "available" },
    { value: "7", status: "available" },
    { value: "8", status: "low" },
    { value: "9", status: "available" },
    { value: "10", status: "out" },
    { value: "11", status: "available" },
  ],
  EU: [
    { value: "39", status: "available" },
    { value: "40", status: "available" },
    { value: "41", status: "low" },
    { value: "42", status: "available" },
    { value: "43", status: "out" },
    { value: "44", status: "available" },
  ],
  US: [
    { value: "7", status: "available" },
    { value: "8", status: "available" },
    { value: "9", status: "low" },
    { value: "10", status: "available" },
    { value: "11", status: "out" },
    { value: "12", status: "available" },
  ],
};

export function ShoeDemo() {
  const [color, setColor] = useState("Black");
  const [system, setSystem] = useState<SizeSystem>("UK");
  const [size, setSize] = useState("8");

  return (
    <div className="flex flex-col gap-10">
      <SubGroup title="ColorSwatchPicker (unavailable = crossed + dimmed)">
        <div className="flex w-full max-w-xl flex-col gap-6">
          <ColorSwatchPicker
            label="Color — রঙ"
            swatches={swatches}
            value={color}
            onChange={setColor}
          />
        </div>
      </SubGroup>
      <SubGroup title="SizeSelector with UK/EU/US toggle">
        <div className="flex w-full max-w-xl flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-body-sm font-medium text-text">System</span>
            <SizeSystemToggle systems={["UK", "EU", "US"] as const} active={system} onChange={setSystem} />
          </div>
          <SizeSelector
            label={`Size — সাইজ (${system})`}
            options={sizesBySystem[system]}
            value={size}
            onChange={setSize}
          />
        </div>
      </SubGroup>
      <SubGroup title="StockBadge states">
        <div className="flex flex-wrap items-center gap-4">
          <StockBadge level="in" />
          <StockBadge level="low" remaining={3} />
          <StockBadge level="out" />
          <span className="flex items-center gap-2 text-body-sm text-muted-c">
            <MoreHorizontal className="size-4" aria-hidden="true" />
            from stockLevel(): qty 2 →
            <StockBadge level={stockLevel(2)} remaining={2} />
          </span>
        </div>
      </SubGroup>
    </div>
  );
}
