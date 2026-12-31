import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import { Providers } from "@/components/providers";
import { restoreStyle } from "@/lib/style-config";
import App from "@/App";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@/app/globals.css";
import "@/app/portfolio.css";
import "@/app/flow.css";

restoreStyle();

// Keep the prerendered article in place until its interactive routes are ready.
async function mount() {
  const Interior = location.pathname === "/" ? undefined : (await import("./interior")).default;
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <BrowserRouter>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <Providers>
            <App Interior={Interior} />
          </Providers>
        </ThemeProvider>
      </BrowserRouter>
    </React.StrictMode>
  );
}

void mount();
