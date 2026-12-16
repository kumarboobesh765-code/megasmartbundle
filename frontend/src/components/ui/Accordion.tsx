import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export function FaqAccordion({
  items,
}: {
  items: Array<{ id: string; question: string; answer: string }>;
}) {
  return (
    <AccordionPrimitive.Root type="single" collapsible className="space-y-3">
      {items.map((item) => (
        <AccordionPrimitive.Item
          key={item.id}
          value={item.id}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft transition-colors hover:border-slate-300"
        >
          <AccordionPrimitive.Header>
            <AccordionPrimitive.Trigger
              className={cn(
                'group flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50/70 sm:px-6 sm:text-base'
              )}
            >
              <span className="min-w-0 pr-4 break-words">{item.question}</span>
              <ChevronDown className="h-5 w-5 shrink-0 text-slate-500 transition-transform duration-300 group-data-[state=open]:rotate-180 group-data-[state=open]:text-amber-600" />
            </AccordionPrimitive.Trigger>
          </AccordionPrimitive.Header>
          <AccordionPrimitive.Content className="break-words px-5 pb-5 pt-1 text-sm leading-relaxed text-slate-600 sm:px-6">
            {item.answer}
          </AccordionPrimitive.Content>
        </AccordionPrimitive.Item>
      ))}
    </AccordionPrimitive.Root>
  );
}
