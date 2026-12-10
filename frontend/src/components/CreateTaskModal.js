import { useState } from "react";
import { Box, Button, Checkbox, Dialog, Field, Icon, Input, Stack, Text, Textarea } from "@chakra-ui/react";
import { CgClose } from "react-icons/cg";

const getErrorMessage = (data) => {
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail)) {
        return data.detail
            .map((error) => {
                const field = Array.isArray(error.loc)
                    ? error.loc.filter((part) => typeof part === "string").join(".")
                    : "";
                return field ? `${field}: ${error.msg}` : error.msg;
            })
            .filter(Boolean)
            .join("; ") || "Unable to create task";
    }
    return "Unable to create task";
};

export const CreateTaskModal = ({ open, groupId, onOpenChange, userToken, onCreated, tasks, statuses }) => {
    const [creating, setCreating] = useState(false);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [startedAt, setStartedAt] = useState("");
    const [dueAt, setDueAt] = useState("");
    const [statusName, setStatusName] = useState("");
    const [prerequisiteTaskIds, setPrerequisiteTaskIds] = useState([]);
    const [error, setError] = useState("");

    const resetForm = () => {
        setTitle("");
        setDescription("");
        setStartedAt("");
        setDueAt("");
        setStatusName("");
        setPrerequisiteTaskIds([]);
        setError("");
    };

    const handleOpenChange = (isOpen) => {
        if (!isOpen && !creating) resetForm();
        onOpenChange(isOpen);
    };

    const togglePrerequisite = (taskId, checked) => {
        setPrerequisiteTaskIds((current) => checked
            ? [...current, taskId]
            : current.filter((id) => id !== taskId));
    };

    const createTask = async (event) => {
        event.preventDefault();
        setError("");
        if (new Date(dueAt) < new Date(startedAt)) {
            setError("Due date cannot be earlier than start date");
            return;
        }

        setCreating(true);
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/tasks/new/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({
                    group_id: Number(groupId),
                    title: title.trim(),
                    description: description.trim(),
                    started_at: new Date(startedAt).toISOString(),
                    due_at: new Date(dueAt).toISOString(),
                    status: statusName.trim() || null,
                    prerequisite_task_ids: prerequisiteTaskIds,
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                setError(getErrorMessage(data));
                return;
            }

            resetForm();
            onOpenChange(false);
            await onCreated?.();
        } catch (requestError) {
            setError(requestError.message || "Could not reach the server");
        } finally {
            setCreating(false);
        }
    };

    return (
        <Dialog.Root open={open} onOpenChange={(event) => handleOpenChange(event.open)}>
            <Dialog.Backdrop />
            <Dialog.Positioner>
                <Dialog.Content maxW="2xl" width="90vw">
                    <Dialog.Header fontSize="2xl">Create Task</Dialog.Header>
                    <Dialog.CloseTrigger asChild>
                        <Button variant="ghost" aria-label="Close dialog" disabled={creating}>
                            <Icon><CgClose /></Icon>
                        </Button>
                    </Dialog.CloseTrigger>
                    <Dialog.Body>
                        <form onSubmit={createTask}>
                            <Stack gap="4">
                                <Field.Root required>
                                    <Field.Label>Task title</Field.Label>
                                    <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required />
                                </Field.Root>
                                <Field.Root required>
                                    <Field.Label>Description</Field.Label>
                                    <Textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} required />
                                </Field.Root>
                                <Box display="grid" gridTemplateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
                                    <Field.Root required>
                                        <Field.Label>Start</Field.Label>
                                        <Input type="datetime-local" value={startedAt} onChange={(event) => setStartedAt(event.target.value)} required />
                                    </Field.Root>
                                    <Field.Root required>
                                        <Field.Label>Due</Field.Label>
                                        <Input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} required />
                                    </Field.Root>
                                </Box>
                                <Field.Root>
                                    <Field.Label>Status (optional)</Field.Label>
                                    <Input
                                        list="task-status-options"
                                        value={statusName}
                                        onChange={(event) => setStatusName(event.target.value)}
                                        placeholder="Choose or enter a status"
                                    />
                                    <datalist id="task-status-options">
                                        {statuses.map((status) => <option key={status.id} value={status.name} />)}
                                    </datalist>
                                </Field.Root>
                                {tasks.length > 0 && (
                                    <Field.Root>
                                        <Field.Label>Prerequisite tasks</Field.Label>
                                        <Stack gap="2" maxH="40" overflowY="auto">
                                            {tasks.map((task) => (
                                                <Checkbox.Root
                                                    key={task.id}
                                                    checked={prerequisiteTaskIds.includes(task.id)}
                                                    onCheckedChange={(event) => togglePrerequisite(task.id, !!event.checked)}
                                                >
                                                    <Checkbox.HiddenInput />
                                                    <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                                                    <Checkbox.Label>{task.text}</Checkbox.Label>
                                                </Checkbox.Root>
                                            ))}
                                        </Stack>
                                    </Field.Root>
                                )}
                                {error && <Text role="alert" color="red.500">{error}</Text>}
                                <Button type="submit" loading={creating}>Create task</Button>
                            </Stack>
                        </form>
                    </Dialog.Body>
                </Dialog.Content>
            </Dialog.Positioner>
        </Dialog.Root>
    );
};