"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { showToast } from "@/lib/hooks/use-toast";
import { boardsService } from "@/lib/services";
import type { BoardHistoryItemDto } from "@/lib/types";

export default function BoardHistoryPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const [history, setHistory] = useState<BoardHistoryItemDto[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        setHistory(await boardsService.history(boardId));
      } catch (error) {
        const message = error instanceof Error ? error.message : "No se pudo cargar historial.";
        showToast("error", message);
      }
    };

    void load();
  }, [boardId]);

  return (
    <Card className="surface-panel">
      <CardHeader className="border-b border-border pb-4">
        <CardTitle>Historial de cambios</CardTitle>
        <CardDescription>Eventos registrados durante ciclo de vida de la directiva.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        <div className="rounded-md border border-border overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Evento</TableHead>
                <TableHead>Descripcion</TableHead>
                <TableHead>Fecha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="h-16 text-center text-muted-foreground">Sin eventos registrados.</TableCell>
                </TableRow>
              ) : (
                history.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.evento}</TableCell>
                    <TableCell>{item.descripcion}</TableCell>
                    <TableCell>{item.fechaCreacion}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <Button asChild variant="outline">
          <Link href={`/directivas/${boardId}`}>Volver al detalle</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
