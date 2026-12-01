"use client";

import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Toast,
  ToastProvider,
  useToast,
} from "@/components/ui/toast";
import { SubGroup } from "./section";

export function DialogSheetDemo() {
  return (
    <div className="flex flex-col gap-8">
      <SubGroup title="Dialog (confirm delete)">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive">Delete product</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Remove “Urban Runner”?</DialogTitle>
              <DialogDescription>
                This removes the product and its 4 variants from the catalog.
                This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Keep product</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="destructive">Delete permanently</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </SubGroup>

      <SubGroup title="Drawer / bottom sheet (mobile-first)">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="secondary">Open filters</Button>
          </SheetTrigger>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
              <SheetDescription>
                Refine by brand, price and size — slides from the bottom on
                mobile.
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-3 px-6 pb-6">
              <div className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3">
                <span className="text-body-sm text-text">Brand — Apex</span>
                <span className="text-caption text-muted-c">3 results</span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3">
                <span className="text-body-sm text-text">Max price — ৳5000</span>
                <span className="text-caption text-muted-c">12 results</span>
              </div>
              <SheetClose asChild>
                <Button block>Apply filters</Button>
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </SubGroup>

      <SubGroup title="Side panel (≥ sm drawer)">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline">Cart summary (right)</Button>
          </SheetTrigger>
          <SheetContent side="right" className="gap-0">
            <SheetHeader>
              <SheetTitle>Your cart</SheetTitle>
              <SheetDescription>2 items · ৳9,700 total</SheetDescription>
            </SheetHeader>
            <div className="flex-1 px-6">
              <ul className="flex flex-col divide-y divide-border">
                <li className="flex justify-between py-4 text-body-sm">
                  <span>Urban Runner · Black/40</span>
                  <span>৳4,200</span>
                </li>
                <li className="flex justify-between py-4 text-body-sm">
                  <span>Classic Derby · Tan/42</span>
                  <span>৳5,500</span>
                </li>
              </ul>
            </div>
            <div className="border-t border-border p-6">
              <SheetClose asChild>
                <Button block>Checkout</Button>
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </SubGroup>
    </div>
  );
}

/** Toast demos: static + live via useToast inside ToastProvider. */
export function ToastsDemo() {
  return (
    <ToastProvider>
      <div className="flex flex-col gap-8">
        <SubGroup title="Static toasts (all variants)">
          <div className="flex w-full max-w-md flex-col gap-3">
            <Toast variant="neutral" title="Item added to cart" description="Urban Runner · Black / 40" />
            <Toast variant="success" title="Order placed" description="ORD-2026-1182 confirmed" />
            <Toast variant="warning" title="Low stock" description="Only 3 pairs left in this size" />
            <Toast variant="danger" title="Payment failed" description="bKash transaction was declined" />
            <Toast variant="info" title="Free shipping" description="On orders over ৳3,000 inside Dhaka" />
          </div>
        </SubGroup>
        <LiveToastDemo />
      </div>
    </ToastProvider>
  );
}

function LiveToastDemo() {
  const { toast } = useToast();
  return (
    <SubGroup title="Live toasts (dismiss after 5s)">
      <div className="flex flex-wrap gap-3">
        <Button
          size="sm"
          onClick={() =>
            toast({ variant: "success", title: "Added to cart", description: "Classic Derby · Tan / 42" })
          }
        >
          Trigger success
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            toast({ variant: "danger", title: "Failed to add", description: "Item out of stock" })
          }
        >
          Trigger danger
        </Button>
      </div>
    </SubGroup>
  );
}

export function EmptyStateDemo() {
  const query = "gold sneakers";
  return (
    <SubGroup title="Empty state">
      <div className="flex w-full max-w-xl flex-col gap-6">
        <div className="rounded-lg border border-dashed border-border-strong bg-surface p-12 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full border border-border bg-surface-muted">
            <SearchX className="size-7 text-muted-c" aria-hidden="true" />
          </span>
          <p className="mt-3 text-h4 text-text">No results for “{query}”</p>
          <p className="mx-auto mt-1 max-w-sm text-body-sm text-muted-c">
            Try a different keyword, or browse all sneakers.
          </p>
          <Button className="mt-4" variant="outline" size="sm">
            Browse all sneakers
          </Button>
        </div>
      </div>
    </SubGroup>
  );
}
