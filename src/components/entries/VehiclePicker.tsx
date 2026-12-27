import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { type Vehicle } from '../../types';

interface VehiclePickerProps {
  vehicles: Vehicle[];
  value: string;
  onChange: (vehicleId: string) => void;
  getName: (vehicle: Vehicle) => string;
  disabled?: boolean;
  placeholder: string;
}

export function VehiclePicker({ vehicles, value, onChange, getName, disabled = false, placeholder }: VehiclePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === value);
  const selectedLabel = selectedVehicle ? `${selectedVehicle.code} — ${getName(selectedVehicle)}` : '';
  const normalizedQuery = query.trim().toLocaleLowerCase('uz-UZ');
  const filteredVehicles = vehicles.filter((vehicle) => {
    if (!normalizedQuery) return true;
    return [vehicle.id, vehicle.code, vehicle.name, vehicle.name_uz]
      .some((field) => String(field ?? '').toLocaleLowerCase('uz-UZ').includes(normalizedQuery));
  });

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (open) searchInputRef.current?.focus();
  }, [open]);

  const selectVehicle = (vehicle: Vehicle) => {
    onChange(vehicle.id);
    setQuery('');
    setOpen(false);
    setHighlightedIndex(0);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setOpen(false);
      setQuery('');
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setHighlightedIndex((index) => Math.min(index + 1, Math.max(filteredVehicles.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (filteredVehicles[highlightedIndex]) {
        selectVehicle(filteredVehicles[highlightedIndex]);
      }
    }
  };

  const openPicker = () => {
    if (disabled) return;
    setQuery('');
    setHighlightedIndex(0);
    setOpen(true);
  };

  return (
    <div ref={containerRef} className="relative">
      {!open ? (
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled}
          className="flex w-full items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-left outline-none transition focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          aria-haspopup="listbox"
          aria-expanded="false"
        >
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className={`min-w-0 flex-1 truncate ${selectedLabel ? 'text-foreground' : 'text-muted-foreground'}`}>
            {selectedLabel || placeholder}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-input bg-background p-0 focus-within:ring-2 focus-within:ring-ring">
          <Search className="ml-3 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value.toLocaleLowerCase('uz-UZ'));
              setHighlightedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            required
            aria-label={placeholder}
            aria-haspopup="listbox"
            aria-expanded="true"
            aria-controls="vehicle-picker-options"
            className="min-w-0 flex-1 bg-transparent px-1 py-2 outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setQuery('');
                setHighlightedIndex(0);
                searchInputRef.current?.focus();
              }}
              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Qidiruvni tozalash"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setOpen(false);
              setQuery('');
            }}
            className="mr-2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Qidiruvni yopish"
          >
            <ChevronDown className="h-4 w-4 rotate-180" aria-hidden="true" />
          </button>
        </div>
      )}
      {open && !disabled && (
        <div
          id="vehicle-picker-options"
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg"
        >
          {filteredVehicles.length > 0 ? filteredVehicles.map((vehicle, index) => (
            <button
              key={vehicle.id}
              type="button"
              role="option"
              aria-selected={vehicle.id === value}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectVehicle(vehicle)}
              className={`flex w-full items-start rounded-md px-3 py-2 text-left text-sm transition ${
                index === highlightedIndex ? 'bg-muted' : 'hover:bg-muted/60'
              } ${vehicle.id === value ? 'font-semibold text-primary' : 'text-foreground'}`}
            >
              <span>{vehicle.code} — {getName(vehicle)}</span>
              <span className="ml-auto pl-3 text-xs text-muted-foreground">{vehicle.id}</span>
            </button>
          )) : (
            <div className="px-3 py-2 text-sm text-muted-foreground">Texnika topilmadi</div>
          )}
        </div>
      )}
    </div>
  );
}
