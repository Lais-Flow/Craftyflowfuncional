
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

interface ColorPickerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onColorSelect: (color: string) => void;
  currentColor: string;
}

const primaryColors = [
  { name: 'Red', base: 'hsl(0, 84%, 60%)', shades: ['hsl(0, 100%, 95%)', 'hsl(0, 100%, 90%)', 'hsl(0, 93%, 82%)', 'hsl(0, 89%, 74%)', 'hsl(0, 84%, 66%)', 'hsl(0, 79%, 58%)', 'hsl(0, 72%, 50%)', 'hsl(0, 74%, 42%)', 'hsl(0, 75%, 34%)', 'hsl(0, 82%, 25%)'] },
  { name: 'Pink', base: 'hsl(340, 82%, 52%)', shades: ['hsl(340, 100%, 95%)', 'hsl(340, 100%, 90%)', 'hsl(340, 93%, 82%)', 'hsl(340, 89%, 74%)', 'hsl(340, 84%, 66%)', 'hsl(340, 79%, 58%)', 'hsl(340, 72%, 50%)', 'hsl(340, 74%, 42%)', 'hsl(340, 75%, 34%)', 'hsl(340, 82%, 25%)'] },
  { name: 'Purple', base: 'hsl(262, 88%, 59%)', shades: ['hsl(262, 100%, 95%)', 'hsl(262, 100%, 90%)', 'hsl(262, 93%, 82%)', 'hsl(262, 89%, 74%)', 'hsl(262, 84%, 66%)', 'hsl(262, 79%, 58%)', 'hsl(262, 72%, 50%)', 'hsl(262, 74%, 42%)', 'hsl(262, 75%, 34%)', 'hsl(262, 82%, 25%)'] },
  { name: 'Indigo', base: 'hsl(240, 84%, 55%)', shades: ['hsl(240, 100%, 95%)', 'hsl(240, 100%, 90%)', 'hsl(240, 93%, 82%)', 'hsl(240, 89%, 74%)', 'hsl(240, 84%, 66%)', 'hsl(240, 79%, 58%)', 'hsl(240, 72%, 50%)', 'hsl(240, 74%, 42%)', 'hsl(240, 75%, 34%)', 'hsl(240, 82%, 25%)'] },
  { name: 'Blue', base: 'hsl(217, 91%, 60%)', shades: ['hsl(217, 100%, 95%)', 'hsl(217, 100%, 90%)', 'hsl(217, 93%, 82%)', 'hsl(217, 89%, 74%)', 'hsl(217, 84%, 66%)', 'hsl(217, 79%, 58%)', 'hsl(217, 72%, 50%)', 'hsl(217, 74%, 42%)', 'hsl(217, 75%, 34%)', 'hsl(217, 82%, 25%)'] },
  { name: 'Green', base: 'hsl(142, 71%, 45%)', shades: ['hsl(142, 90%, 95%)', 'hsl(142, 80%, 90%)', 'hsl(142, 75%, 82%)', 'hsl(142, 70%, 74%)', 'hsl(142, 65%, 66%)', 'hsl(142, 60%, 58%)', 'hsl(142, 71%, 45%)', 'hsl(142, 76%, 38%)', 'hsl(142, 82%, 31%)', 'hsl(142, 90%, 24%)'] },
  { name: 'Orange', base: 'hsl(25, 95%, 53%)', shades: ['hsl(25, 100%, 95%)', 'hsl(25, 100%, 90%)', 'hsl(25, 93%, 82%)', 'hsl(25, 89%, 74%)', 'hsl(25, 84%, 66%)', 'hsl(25, 79%, 58%)', 'hsl(25, 95%, 53%)', 'hsl(25, 90%, 45%)', 'hsl(25, 85%, 38%)', 'hsl(25, 80%, 30%)'] },
  { name: 'Gray', base: 'hsl(215, 14%, 64%)', shades: ['hsl(215, 25%, 95%)', 'hsl(215, 20%, 90%)', 'hsl(215, 18%, 82%)', 'hsl(215, 16%, 74%)', 'hsl(215, 14%, 66%)', 'hsl(215, 13%, 58%)', 'hsl(215, 14%, 50%)', 'hsl(215, 15%, 42%)', 'hsl(215, 17%, 34%)', 'hsl(215, 20%, 25%)'] },
];

export const ColorPickerDialog = ({
  isOpen,
  onClose,
  onColorSelect,
  currentColor,
}: ColorPickerDialogProps) => {
  const [activeColor, setActiveColor] = useState(currentColor);
  const [selectedPalette, setSelectedPalette] = useState(
    primaryColors.find(p => p.shades.includes(currentColor)) ?? primaryColors[1]
  );

  const handleSelectPalette = (palette: typeof primaryColors[0]) => {
    setSelectedPalette(palette);
    setActiveColor(palette.shades[4]); // Select a mid-tone shade by default
  };

  const handleDone = () => {
    onColorSelect(activeColor);
    onClose();
  };
  
  const handleCancel = () => {
    setActiveColor(currentColor); // Revert to original color on cancel
    onClose();
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Selecione uma cor de destaque</DialogTitle>
          <DialogDescription>
            Esta cor será usada nos títulos e detalhes do seu PDF.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
            <h4 className="text-sm font-medium text-muted-foreground">Selecione uma cor</h4>
            <div className="grid grid-cols-8 gap-2">
                {primaryColors.map((color) => (
                <button
                    key={color.name}
                    className={cn(
                    'h-8 w-8 rounded-md border-2 transition-all',
                    selectedPalette.name === color.name
                        ? 'border-ring'
                        : 'border-transparent hover:border-ring/50'
                    )}
                    style={{ backgroundColor: color.base }}
                    onClick={() => handleSelectPalette(color)}
                    aria-label={`Select ${color.name} palette`}
                />
                ))}
            </div>

            <h4 className="text-sm font-medium text-muted-foreground pt-2">Selecione a tonalidade da cor</h4>
            <div className="grid grid-cols-10 gap-1.5">
                {selectedPalette.shades.map((shade) => (
                <button
                    key={shade}
                    className="h-8 w-8 rounded-md relative"
                    style={{ backgroundColor: shade }}
                    onClick={() => setActiveColor(shade)}
                    aria-label={`Select shade ${shade}`}
                >
                    {activeColor === shade && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-md">
                        <Check className="h-5 w-5 text-white" />
                    </div>
                    )}
                </button>
                ))}
            </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={handleCancel}>
            Cancelar
          </Button>
          <Button onClick={handleDone}>Pronto</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
