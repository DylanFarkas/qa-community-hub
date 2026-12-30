"use client";

import { Popover } from "@base-ui/react/popover";
import { SlidersHorizontalIcon } from "lucide-react";
import type { Ref } from "react";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import type { FilterParams } from "@/features/posts/filters";

export type FilterOptions = {
  categories: { id: number; name: string }[];
  members: { username: string; fullName: string }[];
};

type FilterMenuProps = FilterOptions & {
  values: FilterParams;
  /** Se aplica al elegir cada opción. */
  onChange: (changes: Partial<FilterParams>) => void;
  buttonRef: Ref<HTMLButtonElement>;
};

const DATES = [
  { name: "from", label: "Desde" },
  { name: "to", label: "Hasta" },
] as const;

/** Filtros que no se usan a diario: categoría, autor y fechas. */
export function FilterMenu({
  values,
  onChange,
  buttonRef,
  categories,
  members,
}: FilterMenuProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        render={
          <Button
            ref={buttonRef}
            variant="outline"
            size="lg"
            className="px-2.5 sm:px-3.5"
          />
        }
      >
        <SlidersHorizontalIcon aria-hidden />
        <span className="max-sm:sr-only">Filtros</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          align="end"
          sideOffset={8}
          collisionPadding={16}
          className="z-40"
        >
          <Popover.Popup className="flex w-76 flex-col gap-3 rounded-[14px] bg-popover p-4 text-sm shadow-xl ring-1 ring-sidebar-border transition-[opacity,translate] duration-150 ease-out outline-none data-ending-style:opacity-0 data-starting-style:-translate-y-1.5 data-starting-style:opacity-0">
            <Popover.Title className="sr-only">Filtros</Popover.Title>
            <SelectField
              label="Categoría"
              placeholder="Todas"
              allowEmpty
              options={categories.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              value={values.category ?? ""}
              onChange={(event) =>
                onChange({ category: event.target.value || null })
              }
            />
            <SelectField
              label="Autor"
              placeholder="Todo el equipo"
              allowEmpty
              options={members.map(({ username, fullName }) => ({
                value: username,
                label: fullName,
              }))}
              value={values.author ?? ""}
              onChange={(event) =>
                onChange({ author: event.target.value || null })
              }
            />
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-2">
              {DATES.map(({ name, label }) => (
                <TextField
                  key={name}
                  label={label}
                  type="date"
                  defaultValue={values[name] ?? ""}
                  onChange={(event) => {
                    // Al escribir "2026", el campo pasa por los años 2, 20 y 202.
                    const { value } = event.target;
                    if (value === "" || value.startsWith("2")) {
                      onChange({ [name]: value || null });
                    }
                  }}
                />
              ))}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
