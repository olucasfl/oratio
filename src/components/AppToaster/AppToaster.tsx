import { Toaster } from "sonner"

/*
 Toasts do app (sonner) no visual do canvas "Missal iluminado": cartão de
 papel, borda creme, texto vinho, entrada com a mesma curva do resto. Use
 `import { toast } from "sonner"` para disparar. Fica acima do navbar
 (--z-modal) e respeita a safe-area.
*/
export default function AppToaster() {
  return (
    <Toaster
      position="top-center"
      offset={{ top: "calc(12px + env(safe-area-inset-top))" }}
      mobileOffset={{ top: "calc(12px + env(safe-area-inset-top))" }}
      duration={4000}
      toastOptions={{
        unstyled: false,
        style: {
          background: "#fffdf9",
          color: "#3a0709",
          border: "1px solid #eadfce",
          borderRadius: 22,
          fontFamily: "var(--oratio-font-text, 'Cormorant Garamond', serif)",
          fontSize: 18,
          fontWeight: 600,
          boxShadow: "0 22px 40px -20px rgba(58,7,9,.5)",
        },
      }}
      style={{ zIndex: "var(--z-modal, 1200)" } as React.CSSProperties}
    />
  )
}
