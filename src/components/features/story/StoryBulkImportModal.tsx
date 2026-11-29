"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { FiCheck, FiCopy, FiUploadCloud } from "react-icons/fi";
import Button from "@/components/ui/buttons/Button";
import Modal from "@/components/ui/modals/Modal";
import type { CategoryOption } from "@/types/category";

interface StoryBulkImportModalProps {
  categories: CategoryOption[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

const CATEGORY_JSON_SAMPLE = `[
  {
    "name": "Daily Life",
    "sequence": 1
  },
  {
    "name": "Adventure",
    "sequence": 2
  }
]`;

export function StoryBulkImportModal({
  categories,
  onClose,
  onSaved,
}: StoryBulkImportModalProps) {
  const [activeTab, setActiveTab] = useState<"story" | "category">("story");
  const [jsonText, setJsonText] = useState("");
  const [apiError, setApiError] = useState("");
  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedFormat, setCopiedFormat] = useState(false);

  const sampleCategoryName = categories[0]?.name ?? "Daily Life";
  const sampleCategoryId = categories[0]?.id ?? "category-uuid-here";

  const STORY_JSON_SAMPLE = `[
  {
    "title": "A Day at the Lake",
    "text": "The morning sun rose gently over the calm lake. Birds were singing softly in the tall pines along the shoreline. Tom unhitched his wooden rowboat, took deep breaths of the cool air, and pushed off into the mist. It was the peaceful start to a memorable weekend.",
    "categoryName": "${sampleCategoryName}",
    "sequence": 1,
    "isPublished": true
  },
  {
    "title": "The Hidden Treasure Map",
    "text": "While exploring his grandfather's attic, Leo stumbled upon an old wooden chest tucked beneath dusty blankets. Inside, wrapped in faded cloth, lay a hand-drawn map with mysterious coordinates marking a forgotten cove on the northern coast.",
    "categoryId": "${sampleCategoryId}",
    "sequence": 2,
    "isPublished": false
  }
]`;

  const currentSample =
    activeTab === "story" ? STORY_JSON_SAMPLE : CATEGORY_JSON_SAMPLE;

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setApiError("");
    setValidationError("");

    if (!jsonText.trim()) {
      setValidationError("Please paste JSON data to import.");
      return;
    }

    let parsedData: unknown;
    try {
      parsedData = JSON.parse(jsonText);
    } catch {
      setValidationError("Invalid JSON format. Please ensure valid JSON syntax.");
      return;
    }

    if (!Array.isArray(parsedData) || parsedData.length === 0) {
      setValidationError("JSON must be a non-empty array of items.");
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint =
        activeTab === "story"
          ? "/api/story/bulk"
          : "/api/categories/story/bulk";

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
      title="Bulk Import Story Data via JSON"
      className="max-w-3xl"
    >
      <div className="flex border-b border-gray-200 mb-5">
        <button
          type="button"
          onClick={() => {
            setActiveTab("story");
            setJsonText("");
            setApiError("");
            setValidationError("");
          }}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === "story"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          Bulk Stories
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
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          Bulk Categories
        </button>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
            Expected JSON Format ({activeTab === "story" ? "Stories" : "Categories"}):
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCopyFormat}
              className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 cursor-pointer transition-colors"
            >
              {copiedFormat ? <FiCheck className="w-3.5 h-3.5 text-green-600" /> : <FiCopy className="w-3.5 h-3.5" />}
              {copiedFormat ? "Copied!" : "Copy Format"}
            </button>
            <button
              type="button"
              onClick={handleLoadTemplate}
              className="text-xs text-gray-600 hover:text-gray-900 font-medium px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 cursor-pointer transition-colors"
            >
              Fill Sample
            </button>
          </div>
        </div>
        <div className="relative rounded-md border border-gray-200 bg-gray-50 p-3 max-h-48 overflow-y-auto">
          <pre className="text-xs font-mono text-gray-800 whitespace-pre-wrap">{currentSample}</pre>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          {activeTab === "story"
            ? "Either `categoryName` or `categoryId` is required. `sequence` and `isPublished` are optional."
            : "`name` is required. `sequence` is optional."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="jsonText" className="block text-sm font-medium text-gray-700 mb-1">
            JSON Data (Array format)
          </label>
          <textarea
            id="jsonText"
            rows={10}
            className="w-full font-mono text-xs rounded-md border border-gray-300 p-3 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
            placeholder={currentSample}
            value={jsonText}
            onChange={(e) => {
              setJsonText(e.target.value);
              setValidationError("");
              setApiError("");
            }}
            disabled={isSubmitting}
          />
        </div>

        {validationError && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
            {validationError}
          </div>
        )}

        {apiError && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
            {apiError}
          </div>
        )}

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
            disabled={isSubmitting}
            isLoading={isSubmitting}
            icon={<FiUploadCloud className="w-4 h-4" />}
            className="w-full max-sm:px-2 max-sm:gap-1.5 max-sm:text-xs"
          >
            {isSubmitting ? "Importing Data..." : `Submit ${activeTab === "story" ? "Story" : "Category"} JSON`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
