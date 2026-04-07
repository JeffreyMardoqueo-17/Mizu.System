"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { showToast } from "@/lib/hooks/use-toast";
import { boardsService } from "@/lib/services";
import type { BoardDetailDto } from "@/lib/types";

export default function BoardMembersPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const [board, setBoard] = useState<BoardDetailDto | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setBoard(await boardsService.getById(boardId));
      } catch (error) {
        const message = error instanceof Error ? error.message : "No se pudo cargar miembros.";
        showToast("error", message);
      }
    };

    void load();
  }, [boardId]);

  return (
    <Card className="surface-panel">
      <CardHeader className="border-b border-border pb-4">
        <CardTitle>Miembros de directiva</CardTitle>
        <CardDescription>{board?.nombre ?? "Directiva"}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        <div className="rounded-md border border-border overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>DUI</TableHead>
                <TableHead>Rol</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(board?.miembros ?? []).map((member) => (
                <TableRow key={member.usuarioId}>
                  <TableCell>{member.nombreCompleto}</TableCell>
                  <TableCell>{member.dui}</TableCell>
                  <TableCell>{member.rol}</TableCell>
                </TableRow>
              ))}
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
