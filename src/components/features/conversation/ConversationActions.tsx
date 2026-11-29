"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FiPlus, FiUploadCloud } from "react-icons/fi";
import { showSuccessAlert } from "@/components/ui/alerts/Alerts";
import Button from "@/components/ui/buttons/Button";
import { useAuth } from "@/components/features/auth/AuthProvider";
import { CategoryManageButton } from "@/components/features/category/CategoryManageButton";
import type { CategoryOption, CategoryRow } from "@/types/category";
import { ConversationFormModal } from "./ConversationFormModal";
import { ConversationBulkImportModal } from "./ConversationBulkImportModal";

interface ConversationActionsProps {
  nextSequence: number;
  categories: CategoryOption[];
  categoryRows: CategoryRow[];
}

export function ConversationActions({
  nextSequence,
  categories,
  categoryRows,
}: ConversationActionsProps) {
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
        New Conversation
      </Button>

      <Button
        variant="secondary"
        icon={<FiUploadCloud className="h-4 w-4" />}
        onClick={() => setIsBulkOpen(true)}
        className="w-full whitespace-nowrap sm:w-auto max-sm:text-xs max-sm:px-2 max-sm:gap-1.5"
      >
        Bulk JSON
      </Button>

      <CategoryManageButton kind="conversation" categories={categoryRows} />

      {isCreateOpen && (
        <ConversationFormModal
          conversation={null}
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

      {isBulkOpen && (
        <ConversationBulkImportModal
          categories={categories}
          onClose={() => setIsBulkOpen(false)}
          onSaved={(message) => {
            setIsBulkOpen(false);
            showSuccessAlert(message);
            startRefresh(() => router.refresh());
          }}
        />
      )}
    </>
  );
}
