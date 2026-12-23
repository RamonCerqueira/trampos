import { ComponentProps } from 'react';

type Props = ComponentProps<'input'>;

export function Campo({ className = '', ...props }: Props) {
  return (
    <input
      className={`h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-blue-600 ${className}`}
      {...props}
    />
  );
}

