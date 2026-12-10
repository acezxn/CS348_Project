import {
    Box,
    Heading,
    Button,
    Text,
    Input,
    NativeSelect,
    HStack,
    IconButton,
} from "@chakra-ui/react";
import {
    Kanban,
    WillowDark as KanbanTheme,
} from "@svar-ui/react-kanban";
import {
    Gantt,
    WillowDark as GanttTheme,
} from "@svar-ui/react-gantt";
import { useState, useEffect, useMemo } from "react";
import useCookie from "react-use-cookie";
import { CreateTaskModal } from "./CreateTaskModal";
import { FiPlus, FiX, FiTrash2 } from "react-icons/fi";
import "@svar-ui/react-gantt/all.css";
import "@svar-ui/react-kanban/all.css";
import { TaskModal } from "./TaskModal";

const restrictKanbanToMoves = (api) => {
    // Only support dragging and dropping a card
    [
        "add-card",
        "update-card",
        "delete-card",
        "duplicate-card",
        "add-column",
        "delete-column",
        "move-column",
    ].forEach((action) => api.intercept(action, () => false));

    // Disallow reordering within a column
    api.intercept("move-card", ({ id, column }) => {
        const card = api.getCards().find((item) => item.id === id);
        return !!card && column != null && card.column !== column;
    });
};

export const TaskDashboard = ({ groupId }) => {
    const [tasks, setTasks] = useState([]);
    const [links, setLinks] = useState([]);
    const [searchField, setSearchField] = useState("title");
    const [searchQuery, setSearchQuery] = useState("");
    const [statuses, setStatuses] = useState([]);
    const [statusNameToId, setStatusNameToId] = useState({});
    const [userToken] = useCookie("user_token", "");
    const [createTaskOpen, setCreateTaskOpen] = useState(false);

    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);

    // Status creation widget
    const [createStatusOpen, setCreateStatusOpen] = useState(false);
    const [statusName, setStatusName] = useState("");
    const [statusCreating, setStatusCreating] = useState(false);
    const [statusError, setStatusError] = useState("");

    // Status deletion widget
    const [deleteStatusOpen, setDeleteStatusOpen] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState("");
    const [statusDeleting, setStatusDeleting] = useState(false);
    const [deleteStatusError, setDeleteStatusError] = useState("");

    // Task operations
    const createTask = () => setCreateTaskOpen(true);
    const updateTask = async (newTask) => {
        const response = await fetch(
            `${process.env.REACT_APP_BACKEND_URL}/api/tasks/update/`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    ...(userToken
                        ? { Authorization: `Bearer ${userToken}` }
                        : {}),
                },
                body: JSON.stringify({
                    task_id: newTask.id,
                    title: newTask.text,
                    description: newTask.details,
                    started_at: newTask.start.toISOString(),
                    due_at: newTask.end.toISOString(),
                    status: newTask.column === "No status" ? "" : newTask.column,
                    prerequisite_task_ids: newTask.prerequisite_task_ids,
                }),
            }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                typeof data.detail === "string"
                    ? data.detail
                    : "Unable to update task."
            );
        }

        setSelectedTask((prev) =>
            prev?.id === newTask.id ? newTask : prev
        );
        await fetchTasks();
    };

    const [taskMoveError, setTaskMoveError] = useState("");
    const [taskMoving, setTaskMoving] = useState(false);

    const handleCardMove = async ({ id, column }) => {
        const task = tasks.find((task) => task.id === id);

        if (!task || column == null || task.column === column) {
            return;
        }

        setTaskMoveError("");
        setTaskMoving(true);

        // Optimistically update the frontend.
        setTasks((prevTasks) =>
            prevTasks.map((task) =>
                task.id === id
                    ? { ...task, column }
                    : task
            )
        );

        try {
            await updateTask({ ...task, column });
        } catch (error) {
            // Roll back the task status if the request fails
            setTasks((prevTasks) =>
                prevTasks.map((currentTask) =>
                    currentTask.id === id
                        ? { ...currentTask, column: task.column }
                        : currentTask
                )
            );

            setTaskMoveError(error.message);
        } finally {
            setTaskMoving(false);
        }
    };

    const deleteTask = async () => {
        const response = await fetch(
            `${process.env.REACT_APP_BACKEND_URL}/api/tasks/delete/`,
            {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    ...(userToken
                        ? { Authorization: `Bearer ${userToken}` }
                        : {}),
                },
                body: JSON.stringify({
                    task_id: selectedTask.id,
                }),
            }
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                typeof data.detail === "string"
                    ? data.detail
                    : "Unable to delete task."
            );
        }
        setSelectedTask(null);
        await fetchTasks();
    };

    const fetchTasks = async () => {
        const query = new URLSearchParams({
            group_id: String(groupId),
            max_results: "100",
            filter_by: searchField,
            filter_value: searchQuery,
        });

        const response = await fetch(
            `${process.env.REACT_APP_BACKEND_URL}/api/tasks/list/?${query}`,
            {
                headers: userToken
                    ? { Authorization: `Bearer ${userToken}` }
                    : {},
            }
        );

        const data = await response.json();

        if (!response.ok || !Array.isArray(data)) {
            setTasks([]);
            setLinks([]);
            return;
        }

        const validTasks = data.flatMap((task) => {
            if (!task.started_at || !task.due_at) return [];

            const start = new Date(task.started_at);
            const end = new Date(task.due_at);

            if (
                Number.isNaN(start.getTime()) ||
                Number.isNaN(end.getTime()) ||
                end < start
            ) {
                return [];
            }

            return [{
                id: task.id,
                label: task.title,
                column: task.status || "No status",
                status_color: task.status_color || "gray.200",
                text: task.title,
                details: task.description,
                prerequisite_task_ids: task.prerequisite_task_ids || [],
                start,
                end,
                type: "task",
            }];
        });

        const visibleTaskIds = new Set(
            validTasks.map((task) => task.id)
        );

        const taskLinks = data
            .filter((task) => visibleTaskIds.has(task.id))
            .flatMap((task) =>
                (task.prerequisite_task_ids || [])
                    .filter((prerequisiteId) =>
                        visibleTaskIds.has(prerequisiteId)
                    )
                    .map((prerequisiteId) => ({
                        id: `${prerequisiteId}-${task.id}`,
                        source: prerequisiteId,
                        target: task.id,
                        type: "e2s",
                    }))
            );

        setTasks(validTasks);
        setLinks(taskLinks);
    };

    // Status operations
    const fetchStatuses = async () => {
        const query = new URLSearchParams({
            group_id: String(groupId),
        });

        const response = await fetch(
            `${process.env.REACT_APP_BACKEND_URL}/api/tasks/status/list/?${query}`,
            {
                headers: userToken
                    ? { Authorization: `Bearer ${userToken}` }
                    : {},
            }
        );

        const data = await response.json();

        if (!response.ok || !Array.isArray(data)) {
            setStatuses([]);
            setStatusNameToId({});
            throw new Error(
                data.detail || "Failed to fetch statuses."
            );
        }

        setStatusNameToId(
            Object.fromEntries(data.map((status) => [status.name, status.id]))
        );
        setStatuses(
            data.map((status) => ({
                id: status.name,
                label: status.name,
            }))
        );
    };

    const cancelCreateStatus = () => {
        setCreateStatusOpen(false);
        setStatusName("");
        setStatusError("");
    };

    const cancelDeleteStatus = () => {
        setDeleteStatusOpen(false);
        setSelectedStatus("");
        setDeleteStatusError("");
    };

    const openCreateStatus = () => {
        if (statusCreating || statusDeleting) return;

        cancelDeleteStatus();
        setCreateStatusOpen(true);
    };

    const openDeleteStatus = () => {
        if (statusCreating || statusDeleting) return;

        cancelCreateStatus();
        setDeleteStatusOpen(true);
    };

    const createStatus = async (event) => {
        event.preventDefault();

        const name = statusName.trim();

        if (!name || statusCreating || statusDeleting) return;

        // Prevent duplicate or reserved status names
        if (
            name.toLowerCase() === "no status" ||
            statuses.some(
                (status) =>
                    status.label.toLowerCase() === name.toLowerCase()
            )
        ) {
            setStatusError(
                "This status already exists or is reserved."
            );
            return;
        }

        setStatusCreating(true);
        setStatusError("");

        try {
            const response = await fetch(
                `${process.env.REACT_APP_BACKEND_URL}/api/tasks/status/new/`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(userToken
                            ? { Authorization: `Bearer ${userToken}` }
                            : {}),
                    },
                    body: JSON.stringify({
                        group_id: groupId,
                        name,
                    }),
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.detail || "Failed to create status."
                );
            }

            await fetchStatuses();
            cancelCreateStatus();
        } catch (error) {
            setStatusError(error.message);
        } finally {
            setStatusCreating(false);
        }
    };

    const updateStatus = () => { };

    const deleteStatus = async (event) => {
        event.preventDefault();

        if (!selectedStatus || statusDeleting || statusCreating) {
            return;
        }

        const statusId = statusNameToId[selectedStatus];
        if (!statusId || !statuses.some((status) => status.id === selectedStatus)) {
            setDeleteStatusError("The selected status does not exist.");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete "${selectedStatus}"?`
        );

        if (!confirmed) return;

        setStatusDeleting(true);
        setDeleteStatusError("");

        try {
            const response = await fetch(
                `${process.env.REACT_APP_BACKEND_URL}/api/tasks/status/delete/`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                        ...(userToken
                            ? { Authorization: `Bearer ${userToken}` }
                            : {}),
                    },
                    body: JSON.stringify({
                        status_id: statusId,
                    }),
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.detail || "Failed to delete status."
                );
            }

            // Refresh both tasks and statuses because deleting a
            // status may affect the tasks assigned to that status.
            await Promise.all([
                fetchStatuses(),
                fetchTasks(),
            ]);

            cancelDeleteStatus();
        } catch (error) {
            setDeleteStatusError(error.message);
        } finally {
            setStatusDeleting(false);
        }
    };

    const refresh = async () => {
        try {
            await Promise.all([
                fetchTasks(),
                fetchStatuses(),
            ]);
        } catch (error) {
            console.error("Failed to refresh dashboard:", error);
        }
    };

    useEffect(() => {
        cancelCreateStatus();
        cancelDeleteStatus();
        refresh();
    }, [groupId, userToken]);

    const hasUnassignedTasks = tasks.some(
        (task) => task.column === "No status"
    );

    // Stable identity: the board re-initializes when this array changes
    const kanbanColumns = useMemo(
        () => (hasUnassignedTasks
            ? [...statuses, { id: "No status", label: "No status" }]
            : statuses
        ).map((column) => ({ ...column, addCard: false })),
        [statuses, hasUnassignedTasks]
    );

    return (
        <Box width="100%" minWidth="0">
            {/* Dashboard header */}
            <Box
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                gap="3"
                paddingY="5"
            >
                <Heading size="md">Tasks</Heading>

                <Button
                    variant="outline"
                    colorPalette="purple"
                    onClick={createTask}
                >
                    Create Task
                </Button>
            </Box>

            {/* Search bar */}
            <Box
                display="flex"
                flexDirection="row"
                gap="3"
                paddingY="5"
            >
                <Input
                    placeholder="Search tasks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            fetchTasks();
                        }
                    }}
                />

                <NativeSelect.Root
                    width="140px"
                    flexShrink={0}
                >
                    <NativeSelect.Field
                        value={searchField}
                        onChange={(event) =>
                            setSearchField(event.target.value)
                        }
                    >
                        <option value="title">
                            Title
                        </option>

                        <option value="description">
                            Description
                        </option>
                    </NativeSelect.Field>

                    <NativeSelect.Indicator />
                </NativeSelect.Root>

                <Button
                    variant="outline"
                    colorPalette="purple"
                    onClick={fetchTasks}
                >
                    Search
                </Button>
            </Box>

            <TaskModal
                open={isTaskModalOpen}
                onOpenChange={setIsTaskModalOpen}
                task={selectedTask}
                onTaskChange={updateTask}
                onTaskDelete={deleteTask}
            />

            {/* List of tasks */}
            <Box
                display="flex"
                flexDirection="column"
                gap="3"
                paddingY="5"
            >
                {tasks.map((task) => (
                    <Box
                        key={task.id}
                        borderWidth="1px"
                        borderColor="border"
                        borderRadius="lg"
                        padding="3"
                        onClick={() => {
                            setSelectedTask(task);
                            setIsTaskModalOpen(true);
                        }}
                    >
                        <Heading size="sm">
                            {task.text}
                        </Heading>

                        <Text>
                            {task.details}
                        </Text>

                        <Text fontSize="sm" color="fg.muted">
                            Start: {task.start.toLocaleString()} |
                            Due: {task.end.toLocaleString()}
                        </Text>
                    </Box>
                ))}
            </Box>

            {/* Kanban section */}
            <Box marginY="8">
                {/* Kanban toolbar */}
                <Box
                    display="flex"
                    alignItems={{ base: "flex-start", sm: "center" }}
                    justifyContent="space-between"
                    flexWrap="wrap"
                    gap="3"
                    marginBottom="4"
                >
                    <Heading size="sm">
                        Kanban Board
                    </Heading>

                    <HStack gap="2">
                        <Button
                            variant="outline"
                            colorPalette="purple"
                            disabled={statusCreating || statusDeleting}
                            onClick={openCreateStatus}
                        >
                            <FiPlus aria-hidden="true" />
                            Add status
                        </Button>

                        <Button
                            variant="outline"
                            colorPalette="red"
                            disabled={
                                statuses.length === 0 ||
                                statusCreating ||
                                statusDeleting
                            }
                            onClick={openDeleteStatus}
                        >
                            <FiTrash2 aria-hidden="true" />
                            Delete status
                        </Button>
                    </HStack>
                </Box>

                {/* Create status widget */}
                {createStatusOpen && (
                    <Box
                        as="form"
                        onSubmit={createStatus}
                        padding="3"
                        marginBottom="4"
                        borderWidth="1px"
                        borderColor="border"
                        borderRadius="md"
                        bg="bg.panel"
                    >
                        <Box
                            display="flex"
                            flexDirection={{
                                base: "column",
                                sm: "row",
                            }}
                            alignItems={{
                                base: "stretch",
                                sm: "center",
                            }}
                            gap="3"
                        >
                            <Input
                                autoFocus
                                placeholder="New status name"
                                value={statusName}
                                disabled={statusCreating}
                                maxLength={64}
                                aria-label="New status name"
                                onChange={(e) => {
                                    setStatusName(e.target.value);
                                    setStatusError("");
                                }}
                                onKeyDown={(e) => {
                                    if (
                                        e.key === "Escape" &&
                                        !statusCreating
                                    ) {
                                        cancelCreateStatus();
                                    }
                                }}
                            />

                            <HStack flexShrink={0}>
                                <Button
                                    type="submit"
                                    colorPalette="purple"
                                    loading={statusCreating}
                                    disabled={
                                        !statusName.trim() ||
                                        statusCreating
                                    }
                                >
                                    <FiPlus aria-hidden="true" />
                                    Add status
                                </Button>

                                <IconButton
                                    type="button"
                                    variant="ghost"
                                    aria-label="Cancel adding status"
                                    title="Cancel"
                                    disabled={statusCreating}
                                    onClick={cancelCreateStatus}
                                >
                                    <FiX aria-hidden="true" />
                                </IconButton>
                            </HStack>
                        </Box>

                        {statusError && (
                            <Text
                                role="alert"
                                color="red.400"
                                fontSize="sm"
                                marginTop="2"
                            >
                                {statusError}
                            </Text>
                        )}
                    </Box>
                )}

                {/* Delete status widget */}
                {deleteStatusOpen && (
                    <Box
                        as="form"
                        onSubmit={deleteStatus}
                        padding="3"
                        marginBottom="4"
                        borderWidth="1px"
                        borderColor="border"
                        borderRadius="md"
                        bg="bg.panel"
                    >
                        <Box
                            display="flex"
                            flexDirection={{
                                base: "column",
                                sm: "row",
                            }}
                            alignItems={{
                                base: "stretch",
                                sm: "center",
                            }}
                            gap="3"
                        >
                            <NativeSelect.Root
                                flex="1"
                                disabled={statusDeleting}
                            >
                                <NativeSelect.Field
                                    autoFocus
                                    value={selectedStatus}
                                    aria-label="Status to delete"
                                    onChange={(event) => {
                                        setSelectedStatus(
                                            event.target.value
                                        );
                                        setDeleteStatusError("");
                                    }}
                                    onKeyDown={(e) => {
                                        if (
                                            e.key === "Escape" &&
                                            !statusDeleting
                                        ) {
                                            cancelDeleteStatus();
                                        }
                                    }}
                                >
                                    <option value="">
                                        Select status to delete
                                    </option>

                                    {statuses.map((status) => (
                                        <option
                                            key={status.id}
                                            value={status.id}
                                        >
                                            {status.label}
                                        </option>
                                    ))}
                                </NativeSelect.Field>

                                <NativeSelect.Indicator />
                            </NativeSelect.Root>

                            <HStack flexShrink={0}>
                                <Button
                                    type="submit"
                                    colorPalette="red"
                                    loading={statusDeleting}
                                    disabled={
                                        !selectedStatus ||
                                        statusDeleting
                                    }
                                >
                                    <FiTrash2 aria-hidden="true" />
                                    Delete status
                                </Button>

                                <IconButton
                                    type="button"
                                    variant="ghost"
                                    aria-label="Cancel deleting status"
                                    title="Cancel"
                                    disabled={statusDeleting}
                                    onClick={cancelDeleteStatus}
                                >
                                    <FiX aria-hidden="true" />
                                </IconButton>
                            </HStack>
                        </Box>

                        {deleteStatusError && (
                            <Text
                                role="alert"
                                color="red.400"
                                fontSize="sm"
                                marginTop="2"
                            >
                                {deleteStatusError}
                            </Text>
                        )}
                    </Box>
                )}

                {/* Kanban board */}
                <Box
                    width="100%"
                    minWidth="0"
                    height={{ base: "480px", md: "560px" }}
                    borderWidth="1px"
                    borderColor="border"
                    borderRadius="lg"
                    overflow="hidden"
                    padding="2"
                >
                    <KanbanTheme>
                        <div
                            className="task-kanban"
                            style={{
                                width: "100%",
                                height: "100%",
                            }}
                        >
                            <Kanban
                                cards={tasks}
                                columns={kanbanColumns}
                                readonly={taskMoving}
                                init={restrictKanbanToMoves}
                                onMoveCard={handleCardMove}
                            />
                        </div>
                    </KanbanTheme>
                </Box>

                {taskMoveError && (
                    <Text
                        role="alert"
                        color="red.400"
                        fontSize="sm"
                        marginTop="2"
                    >
                        {taskMoveError}
                    </Text>
                )}
            </Box>

            {/* Gantt section */}
            <Box marginY="5">
                <Heading size="sm" marginBottom="3">
                    Gantt Chart
                </Heading>

                <Box
                    width="100%"
                    height="600px"
                    minWidth="0"
                    borderWidth="1px"
                    borderColor="border"
                    borderRadius="lg"
                    overflow="hidden"
                >
                    <GanttTheme>
                        <div
                            className="task-gantt"
                            style={{
                                width: "100%",
                                height: "100%",
                            }}
                        >
                            <Gantt
                                tasks={tasks}
                                links={links}
                                readonly
                            />
                        </div>
                    </GanttTheme>
                </Box>
            </Box>

            {/* Create task modal */}
            <CreateTaskModal
                open={createTaskOpen}
                onOpenChange={setCreateTaskOpen}
                groupId={groupId}
                userToken={userToken}
                tasks={tasks}
                statuses={statuses}
                onCreated={refresh}
            />
        </Box>
    );
};