"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./globals.css";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }));
  return (
    <html lang="en">
      <head><title>Service request operations</title><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
      <body><QueryClientProvider client={client}>{children}</QueryClientProvider></body>
    </html>
  );
}
