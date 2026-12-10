import {
    Badge,
    Box,
    Button,
    Dialog,
    Flex,
    HStack,
    Icon,
    IconButton,
    Portal,
    SimpleGrid,
    Stack,
    Text,
    Textarea,
    Input
} from "@chakra-ui/react";
import { useState, useEffect } from "react";

import {
    CgClose,
    CgCheck,
    CgCalendarDates,
    CgTime,
    CgPen
} from "react-icons/cg";

const DateField = ({
    label,
    value,
    icon,
    editing,
    draft,
    saving,
    onDraftChange,
    onEdit,
    onSave,
    onCancel,
}) => {
    const date = value ? new Date(value) : null;
    const valid = date && !isNaN(date.getTime());

    return (
        <Stack
            gap={2}
            p={4}
            bg="bg.muted"
            borderRadius="lg"
        >
            <Flex align="center" justify="space-between">
                <HStack gap={2} color="fg.muted">
                    <Icon fontSize="lg">{icon}</Icon>
                    <Text fontSize="sm" fontWeight="medium">
                        {label}
                    </Text>
                </HStack>

                {onEdit && (
                    !editing ? (
                        <IconButton
                            variant="ghost"
                            size="sm"
                            rounded="full"
                            aria-label={`Edit ${label.toLowerCase()}`}
                            onClick={onEdit}
                        >
                            <CgPen />
                        </IconButton>
                    ) : (
                        <HStack gap={1}>
                            <IconButton
                                variant="ghost"
                                size="sm"
                                rounded="full"
                                aria-label={`Save ${label.toLowerCase()}`}
                                loading={saving}
                                disabled={saving || !draft}
                                onClick={onSave}
                            >
                                <CgCheck />
                            </IconButton>
                            <IconButton
                                variant="ghost"
                                size="sm"
                                rounded="full"
                                aria-label={`Cancel editing ${label.toLowerCase()}`}
                                disabled={saving}
                                onClick={onCancel}
                            >
                                <CgClose />
                            </IconButton>
                        </HStack>
                    )
                )}
            </Flex>

            {editing ? (
                <Input
                    type="datetime-local"
                    value={draft}
                    onChange={(e) => onDraftChange(e.target.value)}
                    disabled={saving}
                    autoFocus
                />
            ) : (
                <Box>
                    <Text fontWeight="semibold">
                        {valid
                            ? date.toLocaleDateString(undefined, {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                            })
                            : "Not scheduled"}
                    </Text>

                    {valid && (
                        <Text fontSize="sm" color="fg.muted">
                            {date.toLocaleTimeString(undefined, {
                                hour: "numeric",
                                minute: "2-digit",
                            })}
                        </Text>
                    )}
                </Box>
            )}
        </Stack>
    );
};

export const TaskModal = ({ open, onOpenChange, task, onTaskChange, onTaskDelete }) => {
    const [statusFontColor, setStatusFontColor] = useState("#FFFFFF");
    const [titleEditing, setTitleEditing] = useState(false);
    const [descriptionEditing, setDescriptionEditing] = useState(false);
    const [statusEditing, setStatusEditing] = useState(false);
    const [startEditing, setStartEditing] = useState(false);
    const [dueEditing, setDueEditing] = useState(false);

    const [titleDraft, setTitleDraft] = useState("");
    const [descriptionDraft, setDescriptionDraft] = useState("");
    const [startDraft, setStartDraft] = useState("");
    const [dueDraft, setDueDraft] = useState("");
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");

    const startEditingTitle = () => {
        setTitleDraft(task?.text || "");
        setSaveError("");
        setTitleEditing(true);
    };

    const cancelEditingTitle = () => {
        setTitleEditing(false);
        setSaveError("");
    }

    const saveTitle = async () => {
        setSaving(true);
        setSaveError("");
        try {
            await onTaskChange({ ...task, text: titleDraft });
            setTitleEditing(false);
        } catch (error) {
            setSaveError(error.message || "Could not reach the server");
        } finally {
            setSaving(false);
        }
    };

    const startEditingDescription = () => {
        setDescriptionDraft(task?.details || "");
        setSaveError("");
        setDescriptionEditing(true);
    };

    const cancelEditingDescription = () => {
        setDescriptionEditing(false);
        setSaveError("");
    };

    const saveDescription = async () => {
        setSaving(true);
        setSaveError("");
        try {
            await onTaskChange({ ...task, details: descriptionDraft });
            setDescriptionEditing(false);
        } catch (error) {
            setSaveError(error.message || "Could not reach the server");
        } finally {
            setSaving(false);
        }
    };

    const startEditingStart = () => {
        const start = new Date(task.start);

        // trim away timezone suffix
        setStartDraft(
            new Date(start.getTime() - start.getTimezoneOffset() * 60000)
                .toISOString()
                .slice(0, 16)
        );
        setSaveError("");
        setStartEditing(true);
    };

    const cancelEditingStart = () => {
        setStartEditing(false);
        setSaveError("");
    };

    const saveStart = async () => {
        const start = new Date(startDraft);
        if (Number.isNaN(start.getTime())) {
            setSaveError("Enter a valid start date.");
            return;
        }
        if (start > new Date(task.end)) {
            setSaveError("Start cannot be after the due date.");
            return;
        }

        setSaving(true);
        setSaveError("");
        try {
            await onTaskChange({ ...task, start });
            setStartEditing(false);
        } catch (error) {
            setSaveError(error.message || "Could not reach the server");
        } finally {
            setSaving(false);
        }
    };

    const startEditingDue = () => {
        const end = new Date(task.end);

        // trim away timezone suffix
        setDueDraft(
            new Date(end.getTime() - end.getTimezoneOffset() * 60000)
                .toISOString()
                .slice(0, 16)
        );
        setSaveError("");
        setDueEditing(true);
    };

    const cancelEditingDue = () => {
        setDueEditing(false);
        setSaveError("");
    };

    const saveDue = async () => {
        const end = new Date(dueDraft);
        if (Number.isNaN(end.getTime())) {
            setSaveError("Enter a valid due date.");
            return;
        }
        if (end < new Date(task.start)) {
            setSaveError("Due date cannot be before the start date.");
            return;
        }

        setSaving(true);
        setSaveError("");
        try {
            await onTaskChange({ ...task, end });
            setDueEditing(false);
        } catch (error) {
            setSaveError(error.message || "Could not reach the server");
        } finally {
            setSaving(false);
        }
    };

    const deleteTask = async () => {
        const confirmed = window.confirm(
            `Are you sure you want to delete task "${task.text}"?`
        );

        if (!confirmed) return;
        
        setSaving(true);
        setSaveError("");
        try {
            await onTaskDelete(task.id);
            onOpenChange(false);
        } catch (error) {
            setSaveError(error.message || "Could not reach the server");
        } finally {
            setSaving(false);
        }
    };

    const getContrastColor = (hex) => {
        hex = hex.replace("#", "");

        // Support shorthand hex colors (e.g. #fff)
        if (hex.length === 3) {
            hex = hex.split("").map((c) => c + c).join("");
        }

        if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
            return "#FFFFFF";
        }

        const rgb = [
            parseInt(hex.substring(0, 2), 16),
            parseInt(hex.substring(2, 4), 16),
            parseInt(hex.substring(4, 6), 16),
        ].map((value) => {
            value /= 255;

            return value <= 0.04045
                ? value / 12.92
                : Math.pow((value + 0.055) / 1.055, 2.4);
        });

        const luminance =
            0.2126 * rgb[0] +
            0.7152 * rgb[1] +
            0.0722 * rgb[2];

        return luminance > 0.179 ? "#000000" : "#FFFFFF";
    };

    useEffect(() => {
        if (task && task.status_color) {
            setStatusFontColor(getContrastColor(task.status_color));
        }
    }, [task]);

    useEffect(() => {
        setTitleEditing(false);
        setDescriptionEditing(false);
        setStartEditing(false);
        setDueEditing(false);
        setSaveError("");
    }, [open, task?.id]);

    return (
        <Dialog.Root
            open={open}
            onOpenChange={({ open }) => onOpenChange(open)}
            placement="center"
            motionPreset="scale"
            scrollBehavior="inside"
        >
            <Portal>
                <Dialog.Backdrop />

                <Dialog.Positioner>
                    <Dialog.Content
                        maxW="2xl"
                        w="calc(100vw - 32px)"
                        borderRadius="xl"
                        overflow="hidden"
                    >
                        {/* Header */}
                        <Dialog.Header
                            px={6}
                            pt={5}
                            pb={4}
                            borderBottomWidth="1px"
                        >
                            <Stack gap={3} w="full">
                                <Flex
                                    align="center"
                                    justify="space-between"
                                >
                                    <Text
                                        fontSize="sm"
                                        fontWeight="medium"
                                        color="fg.muted"
                                    >
                                        Task Details
                                    </Text>

                                    <Dialog.CloseTrigger asChild>
                                        <IconButton
                                            position="static"
                                            variant="ghost"
                                            size="sm"
                                            aria-label="Close dialog"
                                        >
                                            <CgClose />
                                        </IconButton>
                                    </Dialog.CloseTrigger>
                                </Flex>

                                <Box>
                                    <Badge
                                        bg={task?.status_color || "gray.200"}
                                        color={statusFontColor}
                                        variant="subtle"
                                        size="lg"
                                        borderRadius="full"
                                        px={3}
                                    >
                                        {task?.column || "Unknown"}
                                    </Badge>
                                </Box>

                                <Flex align="center" justify="space-between">
                                    {
                                        !titleEditing ? (
                                            <Dialog.Title
                                                fontSize="2xl"
                                                fontWeight="bold"
                                                lineHeight="short"
                                                overflowWrap="anywhere"
                                            >
                                                {task?.text || "Untitled Task"}
                                            </Dialog.Title>
                                        ) : (
                                            <Input
                                                value={titleDraft}
                                                onChange={(e) => setTitleDraft(e.target.value)}
                                                size="lg"
                                                fontWeight="bold"
                                            />
                                        )
                                    }
                                    {
                                        !titleEditing ? (
                                            <IconButton
                                                variant="ghost"
                                                size="sm"
                                                rounded="full"
                                                aria-label="Edit title"
                                                onClick={startEditingTitle}
                                            >
                                                <CgPen />
                                            </IconButton>
                                        ) : (
                                            <HStack gap={1}>
                                                <IconButton
                                                    variant="ghost"
                                                    size="sm"
                                                    rounded="full"
                                                    aria-label="Save description"
                                                    loading={saving}
                                                    disabled={saving}
                                                    onClick={saveTitle}
                                                >
                                                    <CgCheck />
                                                </IconButton>
                                                <IconButton
                                                    variant="ghost"
                                                    size="sm"
                                                    rounded="full"
                                                    aria-label="Cancel editing description"
                                                    disabled={saving}
                                                    onClick={cancelEditingTitle}
                                                >
                                                    <CgClose />
                                                </IconButton>
                                            </HStack>
                                        )
                                    }
                                </Flex>
                            </Stack>
                        </Dialog.Header>

                        {/* Body */}
                        <Dialog.Body px={6} py={5}>
                            <Stack gap={6}>
                                {/* Schedule */}
                                <SimpleGrid
                                    columns={{ base: 1, sm: 2 }}
                                    gap={3}
                                >
                                    <DateField
                                        label="Start at"
                                        value={task?.start}
                                        icon={<CgCalendarDates />}
                                        editing={startEditing}
                                        draft={startDraft}
                                        saving={saving}
                                        onDraftChange={setStartDraft}
                                        onEdit={startEditingStart}
                                        onSave={saveStart}
                                        onCancel={cancelEditingStart}
                                    />

                                    <DateField
                                        label="Due at"
                                        value={task?.end}
                                        icon={<CgCalendarDates />}
                                        editing={dueEditing}
                                        draft={dueDraft}
                                        saving={saving}
                                        onDraftChange={setDueDraft}
                                        onEdit={startEditingDue}
                                        onSave={saveDue}
                                        onCancel={cancelEditingDue}
                                    />
                                </SimpleGrid>

                                {/* Description */}
                                <Stack gap={3}>
                                    <Flex align="center" justify="space-between">
                                        <Text fontWeight="semibold">
                                            Description
                                        </Text>
                                        {
                                            !descriptionEditing ? (
                                                <IconButton
                                                    variant="ghost"
                                                    size="sm"
                                                    rounded="full"
                                                    aria-label="Edit description"
                                                    onClick={startEditingDescription}
                                                >
                                                    <CgPen />
                                                </IconButton>
                                            ) : (
                                                <HStack gap={1}>
                                                    <IconButton
                                                        variant="ghost"
                                                        size="sm"
                                                        rounded="full"
                                                        aria-label="Save description"
                                                        loading={saving}
                                                        disabled={saving}
                                                        onClick={saveDescription}
                                                    >
                                                        <CgCheck />
                                                    </IconButton>
                                                    <IconButton
                                                        variant="ghost"
                                                        size="sm"
                                                        rounded="full"
                                                        aria-label="Cancel editing description"
                                                        disabled={saving}
                                                        onClick={cancelEditingDescription}
                                                    >
                                                        <CgClose />
                                                    </IconButton>
                                                </HStack>
                                            )
                                        }
                                    </Flex>

                                    <Box
                                        p={4}
                                        borderWidth="1px"
                                        borderRadius="lg"
                                        minH="120px"
                                    >
                                        {
                                            descriptionEditing ? (
                                                <Textarea
                                                    value={descriptionDraft}
                                                    onChange={(e) =>
                                                        setDescriptionDraft(e.target.value)
                                                    }
                                                    disabled={saving}
                                                    autoFocus
                                                />
                                            ) : (
                                                <Text
                                                    fontSize="sm"
                                                    lineHeight="tall"
                                                    whiteSpace="pre-wrap"
                                                    overflowWrap="anywhere"
                                                    color={
                                                        task?.details
                                                            ? "fg"
                                                            : "fg.muted"
                                                    }
                                                >
                                                    {task?.details ||
                                                        "No description provided."}
                                                </Text>
                                            )
                                        }
                                    </Box>
                                </Stack>

                                <Stack gap={3}>
                                    <Text fontWeight="semibold">Danger Zone</Text>
                                    <Button
                                        variant="outline"
                                        colorPalette="red"
                                        onClick={deleteTask}
                                        isLoading={saving}
                                    >
                                        Delete Task
                                    </Button>
                                </Stack>

                                {saveError && (
                                    <Text role="alert" color="red.500" fontSize="sm">
                                        {saveError}
                                    </Text>
                                )}
                            </Stack>
                        </Dialog.Body>

                        {/* Footer */}
                        <Dialog.Footer
                            px={6}
                            py={4}
                            borderTopWidth="1px"
                        >
                            <Dialog.ActionTrigger asChild>
                                <Button variant="outline">
                                    Close
                                </Button>
                            </Dialog.ActionTrigger>
                        </Dialog.Footer>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    );
};