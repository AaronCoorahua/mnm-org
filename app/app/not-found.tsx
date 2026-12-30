import Link from "next/link";

export default function NoEsta() {
  return <p className="px-6 py-40 text-center text-muted-foreground">Aquí no hay nada. <Link href="/" className="font-medium text-foreground underline underline-offset-4">Volver al inicio</Link></p>;
}
