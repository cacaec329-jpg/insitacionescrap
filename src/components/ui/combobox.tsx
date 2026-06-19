import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface ComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  placeholder?: string;
  className?: string;
}

export function Combobox({ value, onChange, options, placeholder = "Seleccionar o escribir…", className }: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value);

  const filtered = options.filter((o) => o.toLowerCase().includes(inputValue.toLowerCase()));

  function handleInputChange(v: string) {
    setInputValue(v);
    onChange(v);
  }

  function handleSelect(selected: string) {
    setInputValue(selected);
    onChange(selected);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between font-normal", className)}
          type="button"
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value || placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput
            placeholder={placeholder}
            value={inputValue}
            onValueChange={handleInputChange}
          />
          <CommandList>
            {filtered.length === 0 && inputValue ? (
              <CommandEmpty
                className="py-2 px-3 text-sm cursor-pointer hover:bg-accent"
                onClick={() => handleSelect(inputValue)}
              >
                Usar &quot;{inputValue}&quot;
              </CommandEmpty>
            ) : (
              <CommandGroup>
                {filtered.map((option) => (
                  <CommandItem key={option} value={option} onSelect={() => handleSelect(option)}>
                    <Check className={cn("mr-2 h-4 w-4", value === option ? "opacity-100" : "opacity-0")} />
                    <span className="capitalize">{option}</span>
                  </CommandItem>
                ))}
                {inputValue && !options.includes(inputValue) && (
                  <CommandItem value={`__custom__${inputValue}`} onSelect={() => handleSelect(inputValue)}>
                    <Check className="mr-2 h-4 w-4 opacity-0" />
                    Usar &quot;{inputValue}&quot;
                  </CommandItem>
                )}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
