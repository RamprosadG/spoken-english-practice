"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FiPlus, FiUploadCloud } from "react-icons/fi";
import { showSuccessAlert } from "@/components/ui/alerts/Alerts";
import Button from "@/components/ui/buttons/Button";
import { useAuth } from "@/components/features/auth/AuthProvider";
import { CategoryManageButton } from "@/components/features/category/CategoryManageButton";
import type { CategoryOption, CategoryRow } from "@/types/category";
import { ListeningFormModal } from "./ListeningFormModal";
import { ListeningBulkImportModal } from "./ListeningBulkImportModal";

interface ListeningActionsProps {
  nextSequence: number;
  categories: CategoryOption[];
  categoryRows: CategoryRow[];
}

export function ListeningActions({
  nextSequence,
  categories,
  categoryRows,
}: ListeningActionsProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [, startRefresh] = useTransition();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);

  if (user?.role !== "admin") {
    return null;
  }

  return (
    <>
      <Button
        icon={<FiPlus className="h-4 w-4" />}
        onClick={() => setIsCreateOpen(true)}
        className="w-full whitespace-nowrap sm:w-auto max-sm:text-xs max-sm:px-2 max-sm:gap-1.5"
      >
        New Listening
      </Button>

      <Button
        icon={<FiUploadCloud className="h-4 w-4" />}
        variant="secondary"
        onClick={() => setIsBulkOpen(true)}
        className="w-full whitespace-nowrap sm:w-auto max-sm:text-xs max-sm:px-2 max-sm:gap-1.5"
      >
        Bulk JSON
      </Button>

      <CategoryManageButton kind="listening" categories={categoryRows} />

      {isBulkOpen && (
        <ListeningBulkImportModal
          categories={categories}
          onClose={() => setIsBulkOpen(false)}
          onSaved={(message) => {
            setIsBulkOpen(false);
            showSuccessAlert(message);
            startRefresh(() => router.refresh());
          }}
        />
      )}

      {isCreateOpen && (
        <ListeningFormModal
          listening={null}
          categories={categories}
          defaultSequence={nextSequence}
          onClose={() => setIsCreateOpen(false)}
          onSaved={(message) => {
            setIsCreateOpen(false);
            showSuccessAlert(message);
            // The library is a server read, so refetch instead of patching
            // local state.
            startRefresh(() => router.refresh());
          }}
        />
      )}
    </>
  );
}
