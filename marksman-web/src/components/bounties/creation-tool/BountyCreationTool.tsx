"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { useBeatmapMetadata } from "@/hooks/useBeatmapMetadata";
import { type ReactNode } from "react";
import { useCreationDraft } from "@/hooks/useCreationDraft";
import LoadingStatus from "@/components/ui/LoadingStatus";
import LoginStep from "./LoginStep";
import BeatmapStep from "./BeatmapStep";
import BeatmapSearch from "./BeatmapSearch";
import GoalStep from "./GoalStep";
import ModsStep from "./ModsStep";
import {
  ExtendedBounty,
  createBountySchema,
  modSettingsSchema,
  osuBeatmapMetadatatoBountyBeatmapMetadata,
} from "@marksman/contracts";
import type {
  BeatmapStepProps,
  GoalStepProps,
  ModsStepProps,
  RewardStepProps,
} from "./creation-tool.types";
import {
  beatmapIdFromInput,
  evaluateRewardValidity,
  isSelectedBeatmapValid,
} from "./creation-tool.utils";
import RewardStep from "./RewardStep";
import CreationSubmit from "./CreationSubmit";
import { useBountyCreation } from "@/hooks/useBountyCreation";
import { BountyCardDisplay } from "../BountyCard";
import BountyPreview from "./BountyPreview";
import { aes_font } from "@/lib/fonts";
import TagsStep from "./TagsStep";

export default function BountyCreationTool() {
  const {
    user,
    loading: accountLoading,
    error: accountError,
    refreshUser,
    refreshBalance,
  } = useAuth();

  const loginProps = {
    user,
    accountLoading,
    accountError,
    refreshUser,
  };

  const { draft, field, clearDraft, ready } = useCreationDraft(user?.identity.id);
  const {
    beatmapInput, selectedBountyType, selectedMinimumGrade,
    selectedMinimumComboPercentage, requireMinimumGrade, requireMinimumAccuracy,
    selectedMinimumAccuracy, customizeStableComboThreshold, modSettings, tags, reward,
  } = draft;
  const setBeatmapInput = field("beatmapInput");
  const setSelectedBountyType = field("selectedBountyType");
  const setSelectedMinimumGrade = field("selectedMinimumGrade");
  const setSelectedMinimumComboPercentage = field("selectedMinimumComboPercentage");
  const setRequireMinimumGrade = field("requireMinimumGrade");
  const setRequireMinimumAccuracy = field("requireMinimumAccuracy");
  const setSelectedMinimumAccuracy = field("selectedMinimumAccuracy");
  const setCustomizeStableComboThreshold = field("customizeStableComboThreshold");
  const setModSettings = field("modSettings");
  const setTags = field("tags");
  const setReward = field("reward");
  const beatmapId = beatmapIdFromInput(beatmapInput);

  const {
    beatmapMetadata: loadedBeatmapMetadata,
    beatmapLookupStatus,
    beatmapLookupError,
    retryLookup,
  } = useBeatmapMetadata(beatmapId);

  const beatmapMetadata =
    loadedBeatmapMetadata?.id === beatmapId ? loadedBeatmapMetadata : null;

  const beatmapValidity = isSelectedBeatmapValid({
    beatmapInput,
    beatmapLookupStatus,
    beatmapMetadata,
  });

  const beatmapStepProps: BeatmapStepProps = {
    onBeatmapSelect: (id) => setBeatmapInput(String(id)),
    beatmapMetadata,
    beatmapLookupStatus,
    beatmapLookupError,
    retryLookup,
    beatmapValidity,
  };

  const goalStepProps: GoalStepProps = {
    selectedBountyType,
    selectedMinimumComboPercentage,
    selectedMinimumGrade,
    requireMinimumGrade,
    setRequireMinimumGrade,
    requireMinimumAccuracy,
    selectedMinimumAccuracy,
    setRequireMinimumAccuracy,
    setSelectedMinimumAccuracy,
    setSelectedBountyType: (type) => {
      if (type === "pass") {
        setModSettings((current) => ({
          ...current,
          required: current.required.filter((mod) => mod !== "NF"),
        }));
      }
      setSelectedBountyType(type);
    },
    setSelectedMinimumGrade,
    setSelectedMinimumComboPercentage,
    beatmapMaxCombo: beatmapMetadata?.max_combo ?? null,
    customizeStableComboThreshold,
    setCustomizeStableComboThreshold,
  };

  const modValidation = modSettingsSchema.safeParse(modSettings);

  const modsStepProps: ModsStepProps = {
    bountyType: selectedBountyType,
    settings: modSettings,
    onModChange: (mod, selection) => {
      setModSettings((current) => {
        if (
          (selection === "required" &&
            selectedBountyType === "pass" &&
            mod === "NF") ||
          (selection === "forbidden" && !current.allowOtherMods)
        ) {
          return current;
        }

        const required = current.required.filter((value) => value !== mod);
        const forbidden = current.forbidden.filter((value) => value !== mod);

        return {
          ...current,
          required: selection === "required" ? [...required, mod] : required,
          forbidden:
            selection === "forbidden" ? [...forbidden, mod] : forbidden,
        };
      });
    },
    onAllowOtherModsChange: (allowed) => {
      setModSettings((current) => ({
        ...current,
        allowOtherMods: allowed,
        forbidden: !allowed
          ? []
          : current.required.includes("HT") || current.forbidden.includes("HT")
            ? current.forbidden
            : [...current.forbidden, "HT"],
      }));
    },
    validationErrors: modValidation.success
      ? []
      : modValidation.error.issues.map((issue) => issue.message),
  };

  const balance = user?.stats.bpBalance ?? null;
  const rewardValidity = evaluateRewardValidity(balance, reward);
  const validationErrors =
    rewardValidity.status === "invalid" ? rewardValidity.reasons : [];

  const rewardStepProps: RewardStepProps = {
    balance,
    reward,
    setReward,
    validationErrors,
  };

  let previewCardContent: BountyCardDisplay | null = null;
  if (beatmapMetadata) {
    const sharedGoalFields = {
      beatmapId: beatmapMetadata.id,
      beatmapChecksum: beatmapMetadata.checksum,
      modRequirement: modSettings,
      minimumGrade: requireMinimumGrade ? selectedMinimumGrade : undefined,
      minimumAccuracy: requireMinimumAccuracy
        ? selectedMinimumAccuracy
        : undefined,
    };

    const previewGoal: ExtendedBounty["goal"] =
      selectedBountyType === "full_combo"
        ? {
            ...sharedGoalFields,
            type: "full_combo",
            minimumComboRatio: customizeStableComboThreshold
              ? selectedMinimumComboPercentage / 100
              : 0.99,
          }
        : {
            ...sharedGoalFields,
            type: "pass",
          };

    previewCardContent = {
      beatmap: osuBeatmapMetadatatoBountyBeatmapMetadata(beatmapMetadata),
      goal: previewGoal,
      rewardBp: Number.isInteger(reward) && reward > 0 ? reward : null,
    };
  }

  const creation = useBountyCreation(refreshUser, refreshBalance, {
    error: draft.error, setError: field("error"), onCreated: clearDraft,
  });
  const finalInput = createBountySchema.safeParse({
    rewardBp: reward,
    goal: previewCardContent?.goal,
    tags,
  });
  const submissionErrors = [
    ...(finalInput.success || !previewCardContent
      ? []
      : finalInput.error.issues
          .filter(
            (issue) =>
              issue.path[0] !== "rewardBp" &&
              !(issue.path[0] === "goal" && issue.path[1] === "modRequirement"),
          )
          .map((issue) => issue.message)),
    ...(beatmapValidity.status === "valid"
      ? []
      : ["Choose an eligible beatmap above before creating the bounty."]),
  ];
  const canSubmit =
    finalInput.success &&
    rewardValidity.status === "valid" &&
    submissionErrors.length === 0 &&
    !accountLoading &&
    !accountError &&
    user !== null;

  const submissionProps = {
    input: finalInput.success ? finalInput.data : null,
    errors: [...new Set(submissionErrors)],
    pending: creation.pending,
    error: creation.error,
    canSubmit,
    onSubmit: () => {
      if (canSubmit && finalInput.success)
        void creation.submit(finalInput.data);
    },
  };

  if (!user || accountLoading || accountError) {
    return (
      <section className="w-full max-w-2xl bg-surface shadow-lg shadow-black/30 rounded p-4">
        <h2 className="text-lg font-bold mb-4">Authentication Status</h2>
        <LoginStep props={loginProps} />
      </section>
    );
  }

  if (!ready) return <LoadingStatus>Loading draft…</LoadingStatus>;

  function renderSection(title: string, content: ReactNode, className = "") {
    return (
      <section
        key={title}
        aria-label={title}
        className={`flex w-full min-w-0 flex-col text-end ${className}`}
      >
        <h2
          className={`text-lg sm:text-2xl font-bold text-foreground-muted ${aes_font.className}`}
        >
          {title}
        </h2>
        <fieldset
          disabled={creation.pending}
          className="flex min-w-0 flex-1 flex-col bg-surface shadow-lg shadow-black/30 rounded p-4"
        >
          <legend className="sr-only">{title}</legend>
          {content}
        </fieldset>
      </section>
    );
  }

  return (
    <div className="grid w-full max-w-6xl grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
      {renderSection(
        "Beatmap Selection",
        <BeatmapSearch
          onSelect={beatmapStepProps.onBeatmapSelect}
          highlight={beatmapId == null}
        />,
        "lg:col-start-1 lg:row-start-1",
      )}
      <section
        aria-label="Bounty Preview"
        className="flex w-full min-w-0 flex-col text-end lg:col-start-2 lg:row-start-1"
      >
        <h2
          className={`text-lg sm:text-2xl font-bold text-foreground-muted ${aes_font.className}`}
        >
          Bounty Preview
        </h2>
        {previewCardContent ? (
          <BountyPreview content={previewCardContent} />
        ) : (
          <p
            className={`flex flex-1 items-center justify-center text-center rounded shadow-lg shadow-black/30 bg-surface p-4 text-sm text-foreground-muted/50 font-bold ${aes_font.className}`}
          >
            [ Try selecting a beatmap first. ]
          </p>
        )}
      </section>
      {renderSection(
        "Beatmap Preview",
        <BeatmapStep props={beatmapStepProps} />,
        "lg:col-start-2 lg:row-start-2",
      )}
      {renderSection(
        "Mod Requirements",
        <ModsStep props={modsStepProps} />,
        "lg:col-start-1 lg:row-start-2",
      )}
      <div className="flex min-w-0 lg:col-start-2 lg:row-start-3">
        {renderSection(
          "Reward Selection",
          <div className="flex flex-1 flex-col gap-4">
            <RewardStep props={rewardStepProps} />
            <div className="mt-auto">
              <CreationSubmit props={submissionProps} />
            </div>
          </div>,
        )}
      </div>
      {renderSection(
        "Completion Goal",
        <GoalStep props={goalStepProps} />,
        "lg:col-start-1 lg:row-start-3",
      )}
      {renderSection(
        "User tags (optional)",
        <TagsStep tags={tags} setTags={setTags} />,
        "lg:col-span-2 lg:row-start-4",
      )}
    </div>
  );
}
