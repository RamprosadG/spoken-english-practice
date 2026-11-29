"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { FiCheck, FiCopy, FiUploadCloud } from "react-icons/fi";
import Button from "@/components/ui/buttons/Button";
import Modal from "@/components/ui/modals/Modal";
import type { CategoryOption } from "@/types/category";

interface ConversationBulkImportModalProps {
  categories: CategoryOption[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

const CATEGORY_JSON_SAMPLE = `[
  {
    "name": "Job Interview Dialogues",
    "sequence": 1
  },
  {
    "name": "Hotel Reservations",
    "sequence": 2
  }
]`;

export function ConversationBulkImportModal({
  categories,
  onClose,
  onSaved,
}: ConversationBulkImportModalProps) {
  const [activeTab, setActiveTab] = useState<"conversation" | "category">("conversation");
  const [jsonText, setJsonText] = useState("");
  const [apiError, setApiError] = useState("");
  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedFormat, setCopiedFormat] = useState(false);

  const sampleCategoryName = categories[0]?.name ?? "Meeting Someone";
  const sampleCategoryId = categories[0]?.id ?? "category-uuid-here";

  const CONVERSATION_JSON_SAMPLE = `[
  {
    "title": "Ordering Food at a Restaurant",
    "speaker1": "Waiter",
    "speaker2": "Customer",
    "description": "A natural dialogue between a customer and a waiter while ordering lunch.",
    "categoryName": "${sampleCategoryName}",
    "lines": [
      "Hello! Welcome to our restaurant. Are you ready to order?",
      "Hi, yes! Could you recommend something light for lunch?",
      "Our grilled chicken salad is very popular today.",
      "That sounds wonderful. I will have that with a glass of lemonade, please."
    ]
  },
  {
    "title": "Asking for Travel Directions",
    "speaker1": "Tourist",
    "speaker2": "Local Resident",
    "description": "Politely asking for help navigating to the nearest train station.",
    "categoryId": "${sampleCategoryId}",
    "lines": [
      "Excuse me, could you tell me how to get to the central station?",
      "Sure! Walk straight for two blocks, then take a right turn.",
      "Is it within walking distance from here?",
      "Yes, it will take you less than ten minutes."
    ]
  }
]`;

  const currentSample = activeTab === "conversation" ? CONVERSATION_JSON_SAMPLE : CATEGORY_JSON_SAMPLE;

  function handleCopyFormat() {
    navigator.clipboard.writeText(currentSample);
    setCopiedFormat(true);
    setTimeout(() => setCopiedFormat(false), 2000);
  }

  function handleLoadTemplate() {
    setJsonText(currentSample);
    setValidationError("");
    setApiError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError("");
    setValidationError("");

    const trimmed = jsonText.trim();
    if (!trimmed) {
      setValidationError("Please paste JSON data in the textarea.");
      return;
    }

    let parsedData: unknown;
    try {
      parsedData = JSON.parse(trimmed);
    } catch (err) {
      setValidationError(
        `Invalid JSON syntax: ${err instanceof Error ? err.message : "Check for missing quotes or commas."}`,
      );
      return;
    }

    if (!Array.isArray(parsedData)) {
      setValidationError("JSON data must be an array of objects (e.g. [ { ... }, { ... } ]).");
      return;
    }

    if (parsedData.length === 0) {
      setValidationError("JSON array cannot be empty.");
      return;
    }

    setIsSubmitting(true);

    try {
      const endpoint =
        activeTab === "conversation"
          ? "/api/conversation/bulk"
          : "/api/categories/conversation/bulk";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedData),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to import JSON data. Please check your format.");
      }

      onSaved(result.message || "Bulk data imported successfully.");
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "An error occurred while importing.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen
      onClose={isSubmitting ? undefined : onClose}
      title="Bulk Import Conversation Data via JSON"
      className="max-w-3xl"
    >
      <div className="flex border-b border-gray-200 mb-5">
        <button
          type="button"
          onClick={() => {
            setActiveTab("conversation");
            setJsonText("");
            setApiError("");
            setValidationError("");
          }}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === "conversation"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Bulk Conversation
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("category");
            setJsonText("");
            setApiError("");
            setValidationError("");
          }}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === "category"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Bulk Conversation Category
        </button>
      </div>

      {apiError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {apiError}
        </div>
      )}

      <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {activeTab === "conversation"
              ? "Expected Conversation JSON Format"
              : "Expected Category JSON Format"}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyFormat}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
            >
              {copiedFormat ? <FiCheck className="h-3.5 w-3.5 text-emerald-600" /> : <FiCopy className="h-3.5 w-3.5" />}
              {copiedFormat ? "Copied" : "Copy Format"}
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={handleLoadTemplate}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
            >
              Fill Sample
            </button>
          </div>
        </div>

        <pre className="max-h-48 overflow-y-auto rounded bg-slate-900 p-3 text-xs text-slate-200 font-mono sidebar-scrollbar">
          {currentSample}
        </pre>

        <div className="mt-2 text-xs text-slate-500 leading-relaxed">
          {activeTab === "conversation" ? (
            <>
              <strong>Notes:</strong> Each object requires <code>title</code>, <code>speaker1</code>, <code>speaker2</code>, <code>description</code>, <code>lines</code> (array of at least 2 strings), and either <code>categoryId</code> or <code>categoryName</code>. Optional: <code>sequence</code> and <code>isPublished</code> (true/false).
            </>
          ) : (
            <>
              <strong>Notes:</strong> Each object requires <code>name</code>. Optional: <code>sequence</code> (auto-assigned if omitted).
            </>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="conversation-json-textarea" className="text-sm font-semibold text-slate-800">
            Paste JSON Data Array:
          </label>
          <textarea
            id="conversation-json-textarea"
            name="json"
            rows={10}
            required
            placeholder={`Paste your JSON array here, e.g. [\n  {\n    ...\n  }\n]`}
            value={jsonText}
            onChange={(e) => {
              setJsonText(e.target.value);
              if (validationError) setValidationError("");
              if (apiError) setApiError("");
            }}
            className={`w-full font-mono rounded-lg border bg-white p-3 text-xs text-slate-900 shadow-xs outline-none transition-all duration-200 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 ${
              validationError
                ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                : "border-gray-300 focus:border-indigo-500"
            }`}
          />
          {validationError && (
            <span className="text-xs font-medium text-red-600">
              {validationError}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-full max-sm:px-2 max-sm:gap-1.5 max-sm:text-xs"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            icon={<FiUploadCloud className="h-4 w-4" />}
            isLoading={isSubmitting}
            disabled={isSubmitting}
            className="w-full max-sm:px-2 max-sm:gap-1.5 max-sm:text-xs"
          >
            {isSubmitting ? "Importing Data..." : `Submit ${activeTab === "conversation" ? "Conversation" : "Category"} JSON`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
