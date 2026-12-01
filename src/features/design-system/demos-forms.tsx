"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  DropdownSubMenu,
  DropdownSubMenuContent,
  DropdownSubMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SubGroup } from "./section";

export function FormControlsDemo() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("017");
  const [pay, setPay] = useState("cod");
  const [system, setSystem] = useState("eu");
  const [checked, setChecked] = useState(true);
  const [switchOn, setSwitchOn] = useState(true);

  return (
    <div className="flex w-full max-w-xl flex-col gap-8">
      <SubGroup title="Field pattern: label + control + hint/error">
        <div className="flex flex-col gap-6">
          <Field label="Email" htmlFor="ds-email" hint="We'll send order updates here.">
            <Input
              id="ds-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Mobile number" htmlFor="ds-phone" error="Enter a valid 11-digit BD number (01XXXXXXXXX).">
            <Input
              id="ds-phone"
              inputMode="numeric"
              placeholder="01XXXXXXXXX"
              invalid
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <Field label="Required: delivery address" htmlFor="ds-addr" required>
            <Textarea id="ds-addr" placeholder="House, road, area, city" />
          </Field>
        </div>
      </SubGroup>

      <SubGroup title="Input with adornments + states">
        <div className="flex flex-col gap-4">
          <Input placeholder="Search shoes…" prefix="🔍" />
          <Input placeholder="Quantity in taka" suffix="৳" />
          <Input disabled placeholder="Disabled input" />
          <Input placeholder="Read-only input" readOnly value="SHOE-2026-BLK" />
        </div>
      </SubGroup>

      <SubGroup title="Select + Radio + Checkbox + Switch">
        <div className="flex flex-col gap-6">
          <Field label="Payment method" htmlFor="ds-pay">
            <Select
              id="ds-pay"
              value={pay}
              onChange={(e) => setPay(e.target.value)}
              placeholder="Choose payment"
            >
              <option value="cod">Cash on Delivery</option>
              <option value="bkash">bKash</option>
              <option value="nagad">Nagad</option>
            </Select>
          </Field>
          <Field label="Size system" htmlFor="ds-size">
            <Select
              id="ds-size"
              value={system}
              onChange={(e) => setSystem(e.target.value)}
            >
              <option value="uk">UK</option>
              <option value="eu">EU</option>
              <option value="us">US</option>
            </Select>
          </Field>
          <RadioGroup
            value={pay}
            onValueChange={setPay}
            className="gap-3"
            aria-label="Payment method"
          >
            <label className="flex cursor-pointer items-center gap-3 text-body-sm text-text">
              <RadioGroupItem value="cod" />
              Cash on Delivery
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-body-sm text-text">
              <RadioGroupItem value="bkash" />
              bKash (send money)
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-body-sm text-text">
              <RadioGroupItem value="nagad" />
              Nagad
            </label>
          </RadioGroup>
          <div className="flex flex-wrap items-center gap-8">
            <label className="flex cursor-pointer items-center gap-3 text-body-sm text-text">
              <Checkbox
                checked={checked}
                onCheckedChange={(v) => setChecked(v === true)}
              />
              Gift wrap (৳30)
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-body-sm text-text">
              <Checkbox disabled />
              Sold out option
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-body-sm text-text">
              <Switch checked={switchOn} onCheckedChange={setSwitchOn} />
              Email me restock alerts
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-body-sm text-muted-c">
              <Switch disabled />
              Disabled switch
            </label>
          </div>
        </div>
      </SubGroup>
    </div>
  );
}

export function OverlaysDemo() {
  const [font, setFont] = useState("inter");
  const [showA11y, setShowA11y] = useState(true);
  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex flex-col gap-8">
        <SubGroup title="Tooltip (hover me)">
          <div className="flex flex-wrap items-center gap-6">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="h-11 cursor-pointer rounded-md border border-border bg-surface-raised px-4 text-body-sm text-text outline-offset-2 hover:border-border-strong"
                >
                  Size guide
                </button>
              </TooltipTrigger>
              <TooltipContent>
                UK-EU conversion: UK 8 ≈ EU 42 ≈ US 9
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="h-11 cursor-pointer rounded-md border border-border bg-surface-raised px-4 text-body-sm text-text outline-offset-2 hover:border-border-strong"
                >
                  Free returns
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                7-day return window on unused pairs
              </TooltipContent>
            </Tooltip>
          </div>
        </SubGroup>

        <SubGroup title="Dropdown menu">
          <div className="flex flex-wrap items-center gap-6">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="h-11 cursor-pointer rounded-md border border-border bg-surface-raised px-4 text-body-sm font-medium text-text outline-offset-2 hover:border-border-strong"
                >
                  Sort: Featured ▾
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>Sort by</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Price: low → high</DropdownMenuItem>
                <DropdownMenuItem>Price: high → low</DropdownMenuItem>
                <DropdownMenuItem>Newest first</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive>
                  Clear filters
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="h-11 cursor-pointer rounded-md border border-border bg-surface-raised px-4 text-body-sm font-medium text-text outline-offset-2 hover:border-border-strong"
                >
                  Settings ▾
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuCheckboxItem
                  checked={showA11y}
                  onCheckedChange={(v) => setShowA11y(v === true)}
                >
                  Reduced motion
                </DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Font</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={font} onValueChange={setFont}>
                  <DropdownMenuRadioItem value="inter">Inter</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="hind">Hind Siliguri</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownSubMenu>
                  <DropdownSubMenuTrigger>Advanced</DropdownSubMenuTrigger>
                  <DropdownSubMenuContent>
                    <DropdownMenuItem>
                      Clear cache <DropdownMenuShortcut>⌘K</DropdownMenuShortcut>
                    </DropdownMenuItem>
                    <DropdownMenuItem>Reset app</DropdownMenuItem>
                  </DropdownSubMenuContent>
                </DropdownSubMenu>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </SubGroup>
      </div>
    </TooltipProvider>
  );
}
