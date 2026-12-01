"use client";

import { Heart, ShoppingCart, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { SubGroup } from "./section";
import { Check, CreditCard } from "lucide-react";

export function ButtonsDemo() {
  return (
    <div className="flex flex-col gap-8">
      <SubGroup title="Variants">
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
        </div>
      </SubGroup>
      <SubGroup title="Sizes">
        <div className="flex flex-wrap items-center gap-4">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </div>
      </SubGroup>
      <SubGroup title="With icon + loading">
        <div className="flex flex-wrap items-center gap-4">
          <Button>
            <ShoppingCart className="size-4" aria-hidden="true" />
            Add to cart
          </Button>
          <Button loading>Loading</Button>
          <Button loading loadingText="Placing order…">
            Place order
          </Button>
        </div>
      </SubGroup>
      <SubGroup title="Disabled + block">
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Button disabled>Disabled</Button>
          <Button block variant="secondary">
            Full width
          </Button>
        </div>
      </SubGroup>
      <SubGroup title="IconButton">
        <div className="flex flex-wrap items-center gap-4">
          <IconButton icon={Heart} label="Add to wishlist" variant="outline" />
          <IconButton icon={Trash2} label="Remove item" variant="ghost" />
          <IconButton icon={CreditCard} label="Pay by card" variant="primary" size="sm" />
          <IconButton icon={Check} label="Confirm" variant="destructive" size="lg" />
        </div>
      </SubGroup>
    </div>
  );
}

export function BadgesChipsDemo() {
  const [chips, setChips] = useState(["Sneakers", "Formal", "Sports"]);
  return (
    <div className="flex flex-col gap-8">
      <SubGroup title="Badges">
        <div className="flex flex-wrap items-center gap-3">
          <Badge>Neutral</Badge>
          <Badge variant="accent" dot>Accent</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="success" dot>In stock</Badge>
          <Badge variant="warning">Low</Badge>
          <Badge variant="danger">Out</Badge>
          <Badge variant="info">New</Badge>
        </div>
      </SubGroup>
      <SubGroup title="Chips (toggle + removable)">
        <div className="flex flex-wrap items-center gap-3">
          {chips.map((c) => (
            <Chip
              key={c}
              selected
              removable
              onRemove={() => setChips((p) => p.filter((x) => x !== c))}
            >
              {c}
            </Chip>
          ))}
          {chips.length === 0 && (
            <span className="text-body-sm text-muted-c">All removed — reload state</span>
          )}
          <Chip>Not selected</Chip>
          <Chip selected>Selected</Chip>
        </div>
      </SubGroup>
    </div>
  );
}

export function SkeletonsDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <SubGroup title="Product card skeleton">
        <div className="flex gap-4 rounded-lg border border-border bg-surface-raised p-4">
          <Skeleton className="size-24 rounded-md" />
          <div className="flex flex-1 flex-col gap-2 py-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="mt-2 h-7 w-20" />
          </div>
        </div>
      </SubGroup>
      <SubGroup title="Text skeleton">
        <SkeletonText lines={3} />
      </SubGroup>
    </div>
  );
}

export function TabsAccordionDemo() {
  return (
    <div className="flex flex-col gap-10">
      <SubGroup title="Tabs">
        <Tabs defaultValue="sizing" className="w-full max-w-md">
          <TabsList>
            <TabsTrigger value="sizing">Sizing</TabsTrigger>
            <TabsTrigger value="materials">Materials</TabsTrigger>
            <TabsTrigger value="care" disabled>
              Care (disabled)
            </TabsTrigger>
          </TabsList>
          <TabsContent value="sizing">
            <p className="text-body-sm text-muted-c">
              UK/EU/US conversion table and fit notes live here.
            </p>
          </TabsContent>
          <TabsContent value="materials">
            <p className="text-body-sm text-muted-c">
              Full-grain leather upper, EVA midsole, rubber outsole.
            </p>
          </TabsContent>
        </Tabs>
      </SubGroup>
      <SubGroup title="Accordion">
        <Accordion
          type="single"
          collapsible
          defaultValue="shipping"
          className="w-full max-w-md rounded-lg border border-border bg-surface-raised px-4"
        >
          <AccordionItem value="shipping">
            <AccordionTrigger>Shipping & delivery</AccordionTrigger>
            <AccordionContent>
              Inside Dhaka: 1–2 days, ৳60. Outside: 3–5 days, ৳120.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="returns">
            <AccordionTrigger>Returns</AccordionTrigger>
            <AccordionContent>
              7-day return on unused pairs with original box.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="payment">
            <AccordionTrigger>Payment methods</AccordionTrigger>
            <AccordionContent>
              Cash on Delivery, bKash, Nagad.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </SubGroup>
    </div>
  );
}
