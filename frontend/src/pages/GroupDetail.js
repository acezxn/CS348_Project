import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import useCookie from "react-use-cookie";
import {
    Badge,
    Box,
    Button,
    Checkbox,
    Dialog,
    Field,
    Heading,
    Icon,
    IconButton,
    Input,
    Skeleton,
    Stack,
    Tabs,
    Text,
    Textarea,
} from "@chakra-ui/react";
import { CgClose } from "react-icons/cg";
import { FiCheck } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { CreateForumModal } from "../components/CreateForumModal";
import { ForumCard } from "../components/ForumCard";
import { TaskDashboard } from "../components/TaskDashboard";

const getErrorMessage = (data, fallback) => {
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
            .join("; ") || fallback;
    }
    return fallback;
};

export const GroupDetail = () => {
    const { group_id: groupId } = useParams();
    const navigate = useNavigate();
    const [userToken] = useCookie("user_token", "");
    const [group, setGroup] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [forums, setForums] = useState([]);
    const [forumError, setForumError] = useState("");
    const [createForumOpen, setCreateForumOpen] = useState(false);
    const [membersOpen, setMembersOpen] = useState(false);
    const [joinRequests, setJoinRequests] = useState([]);
    const [joinRequestOpen, setJoinRequestOpen] = useState(false);
    const [joinRequestError, setJoinRequestError] = useState("");
    const [updatingRequestId, setUpdatingRequestId] = useState(null);
    const [requesting, setRequesting] = useState(false);
    const [requestMessage, setRequestMessage] = useState("");
    const [settings, setSettings] = useState(null);
    const [savingSettings, setSavingSettings] = useState(false);
    const [settingsMessage, setSettingsMessage] = useState("");
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const fetchGroup = async () => {
        setLoading(true);
        setError("");
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/${groupId}`, {
                headers: userToken ? { Authorization: `Bearer ${userToken}` } : {},
            });
            const data = await response.json();
            if (!response.ok) {
                setError(getErrorMessage(data, "Unable to load this group"));
                setGroup(null);
                return;
            }
            setGroup(data);
        } catch (fetchError) {
            setError("Could not reach the server");
        } finally {
            setLoading(false);
        }
    };

    const fetchJoinRequests = useCallback(async () => {
        setJoinRequestError("");
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/${groupId}/join-requests`, {
                headers: userToken ? { Authorization: `Bearer ${userToken}` } : {},
            });
            const data = await response.json();
            if (!response.ok) {
                setJoinRequestError(getErrorMessage(data, "Unable to list join requests"));
                setJoinRequests([]);
                return;
            }
            setJoinRequests(Array.isArray(data) ? data : []);
        } catch (fetchError) {
            setJoinRequestError("Could not reach the server");
        }
    }, [groupId, userToken]);

    const fetchForums = useCallback(async () => {
        setForumError("");
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/forums/list/?group_id=${encodeURIComponent(groupId)}`, {
                headers: userToken ? { Authorization: `Bearer ${userToken}` } : {},
            });
            const data = await response.json();
            if (!response.ok) {
                setForumError(getErrorMessage(data, "Unable to list forums"));
                setForums([]);
                return;
            }
            setForums(Array.isArray(data) ? data : []);
        } catch (fetchError) {
            setForumError("Could not reach the server");
        }
    }, [userToken]);


    useEffect(() => {
        fetchGroup();
        fetchForums();
    }, [fetchForums, groupId, userToken]);

    useEffect(() => {
        if (group?.is_owner) fetchJoinRequests();
        else setJoinRequests([]);
    }, [group?.is_owner, fetchJoinRequests]);

    useEffect(() => {
        if (group) {
            setSettings({
                name: group.name,
                description: group.description || "",
                idea_title: group.idea_title,
                idea_description: group.idea_description,
                total_spots: group.total_spots,
                accepting_joins: group.accepting_joins,
                tags: (group.categories || []).join(", "),
            });
        }
    }, [group]);

    const requestToJoin = async () => {
        setRequesting(true);
        setRequestMessage("");
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/${groupId}/join-requests`, {
                method: "POST",
                headers: { Authorization: `Bearer ${userToken}` },
            });
            const data = await response.json();
            if (!response.ok) {
                setRequestMessage(getErrorMessage(data, "Unable to send join request"));
                return;
            }
            await fetchGroup();
            setRequestMessage("Your join request has been sent.");
        } catch (fetchError) {
            setRequestMessage("Could not reach the server");
        } finally {
            setRequesting(false);
        }
    };

    const handleJoinRequest = async (request, accept) => {
        setUpdatingRequestId(request.id);
        setJoinRequestError("");
        try {
            const query = new URLSearchParams({ accept: String(accept) });
            const response = await fetch(
                `${process.env.REACT_APP_BACKEND_URL}/api/groups/${groupId}/join-requests/${request.id}/close?${query}`,
                {
                    method: "POST",
                    headers: { Authorization: `Bearer ${userToken}` },
                }
            );
            const data = await response.json();
            if (!response.ok) {
                setJoinRequestError(getErrorMessage(data, "Unable to update join request"));
                return;
            }
            setJoinRequests((requests) => requests.filter((item) => item.id !== request.id));
            if (accept) await fetchGroup();
        } catch (fetchError) {
            setJoinRequestError("Could not reach the server");
        } finally {
            setUpdatingRequestId(null);
        }
    };

    const saveSettings = async (event) => {
        event.preventDefault();
        setSavingSettings(true);
        setSettingsMessage("");
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/${groupId}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({
                    ...settings,
                    total_spots: Number(settings.total_spots),
                    tags: [...new Set(settings.tags.split(",").map((tag) => tag.trim()).filter(Boolean))],
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                setSettingsMessage(getErrorMessage(data, "Unable to save group settings"));
                return;
            }
            await fetchGroup();
            setSettingsMessage("Settings saved.");
        } catch (fetchError) {
            setSettingsMessage("Could not reach the server");
        } finally {
            setSavingSettings(false);
        }
    };

    const deleteGroup = async () => {
        setDeleting(true);
        setSettingsMessage("");
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/${groupId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${userToken}` },
            });
            if (!response.ok) {
                const data = await response.json();
                setSettingsMessage(getErrorMessage(data, "Unable to delete group"));
                return;
            }
            navigate("/");
        } catch (fetchError) {
            setSettingsMessage("Could not reach the server");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <>
            <Navbar />
            <Box maxW="5xl" marginX="auto" paddingX={{ base: "4", md: "6" }} paddingY="8">
                {loading ? (
                    <Stack gap="4">
                        <Skeleton height="10" width="60%" />
                        <Skeleton height="6" />
                        <Skeleton height="6" width="80%" />
                    </Stack>
                ) : error ? (
                    <Stack gap="4" align="start">
                        <Text role="alert" color="red.500">{error}</Text>
                        <Button asChild variant="outline"><Link to="/">Back to groups</Link></Button>
                    </Stack>
                ) : group && (
                    <Stack gap="6">
                        <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="3">
                            <Heading size="xl">{group.name}</Heading>
                            <Box>
                                <Button variant="outline" onClick={() => setMembersOpen(true)}>
                                    Members ({group.members.length})
                                </Button>
                                {group.is_owner && (
                                    <Button variant="outline" onClick={() => setJoinRequestOpen(true)}>
                                        Join Requests ({joinRequests.length})
                                    </Button>
                                )}
                            </Box>
                        </Box>

                        <Stack gap="4" borderBottomWidth="1px" paddingBottom="6">
                            <Box>
                                <Text fontSize="sm" fontWeight="semibold" color="fg.muted">Group description</Text>
                                <Text>{group.description || "No description provided."}</Text>
                            </Box>
                            <Box>
                                <Text fontSize="sm" fontWeight="semibold" color="fg.muted">Idea</Text>
                                <Text fontWeight="semibold">{group.idea_title}</Text>
                                <Text>{group.idea_description}</Text>
                            </Box>
                            {group.categories?.length > 0 && (
                                <Box>
                                    <Text fontSize="sm" fontWeight="semibold" color="fg.muted">Categories</Text>
                                    <Text>{group.categories.join(", ")}</Text>
                                </Box>
                            )}
                        </Stack>

                        {group.is_member ? (
                            <Tabs.Root defaultValue="forums">
                                <Tabs.List>
                                    <Tabs.Trigger value="forums">Forums</Tabs.Trigger>
                                    <Tabs.Trigger value="tasks">Tasks</Tabs.Trigger>
                                    {group.is_owner && <Tabs.Trigger value="settings">Settings</Tabs.Trigger>}
                                </Tabs.List>
                                <Tabs.Content value="forums">
                                    {
                                        loading ? (
                                            <Stack gap="3" paddingY="5">
                                                <Skeleton height="8" />
                                                <Skeleton height="20" />
                                                <Skeleton height="20" />
                                            </Stack>
                                        ) : (
                                            <>
                                                <Box display="flex" alignItems="center" justifyContent="space-between" gap="3" paddingY="5">
                                                    <Heading size="md">Forums</Heading>
                                                    <Button variant="outline" colorPalette="purple" onClick={() => setCreateForumOpen(true)}>
                                                        Create forum
                                                    </Button>
                                                </Box>
                                                {
                                                    forumError ? (
                                                        <Text role="alert" color="red.500">{forumError}</Text>
                                                    ) : forums.length === 0 ? (
                                                        <Text>No forums available</Text>
                                                    ) : (
                                                        forums.map((forum) => (
                                                            <ForumCard key={forum.id} id={forum.id} groupId={group.id} />
                                                        ))
                                                    )
                                                }
                                            </>
                                        )
                                    }
                                </Tabs.Content>
                                <Tabs.Content value="tasks">
                                    {
                                        loading ? (
                                            <Stack gap="3" paddingY="5">
                                                <Skeleton height="8" />
                                                <Skeleton height="20" />
                                                <Skeleton height="20" />
                                            </Stack>
                                        ) : (
                                            <Stack gap="5" paddingY="5">
                                                <TaskDashboard groupId={group.id} />
                                            </Stack>
                                        )
                                    }
                                </Tabs.Content>
                                {group.is_owner && settings && (
                                    <Tabs.Content value="settings">
                                        <Stack gap="5" paddingY="5">
                                            <form onSubmit={saveSettings}>
                                                <Stack gap="4">
                                                    <Field.Root required>
                                                        <Field.Label>Group name</Field.Label>
                                                        <Input
                                                            value={settings.name}
                                                            onChange={(event) => setSettings({ ...settings, name: event.target.value })}
                                                            minLength={3}
                                                            maxLength={64}
                                                        />
                                                    </Field.Root>
                                                    <Field.Root>
                                                        <Field.Label>Group description</Field.Label>
                                                        <Textarea
                                                            value={settings.description}
                                                            onChange={(event) => setSettings({ ...settings, description: event.target.value })}
                                                            maxLength={512}
                                                        />
                                                    </Field.Root>
                                                    <Field.Root required>
                                                        <Field.Label>Idea title</Field.Label>
                                                        <Input
                                                            value={settings.idea_title}
                                                            onChange={(event) => setSettings({ ...settings, idea_title: event.target.value })}
                                                            minLength={3}
                                                            maxLength={128}
                                                        />
                                                    </Field.Root>
                                                    <Field.Root required>
                                                        <Field.Label>Idea description</Field.Label>
                                                        <Textarea
                                                            value={settings.idea_description}
                                                            onChange={(event) => setSettings({ ...settings, idea_description: event.target.value })}
                                                            minLength={3}
                                                            maxLength={512}
                                                        />
                                                    </Field.Root>
                                                    <Field.Root required>
                                                        <Field.Label>Total spots</Field.Label>
                                                        <Input
                                                            type="number"
                                                            min={group.enrolled_count}
                                                            value={settings.total_spots}
                                                            onChange={(event) => setSettings({ ...settings, total_spots: event.target.value })}
                                                        />
                                                    </Field.Root>
                                                    <Field.Root>
                                                        <Field.Label>Categories</Field.Label>
                                                        <Input
                                                            value={settings.tags}
                                                            onChange={(event) => setSettings({ ...settings, tags: event.target.value })}
                                                            placeholder="Separate categories with commas"
                                                        />
                                                        <Field.HelperText>Separate multiple categories with commas.</Field.HelperText>
                                                    </Field.Root>
                                                    <Checkbox.Root
                                                        checked={settings.accepting_joins}
                                                        onCheckedChange={(event) => setSettings({ ...settings, accepting_joins: !!event.checked })}
                                                    >
                                                        <Checkbox.HiddenInput />
                                                        <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                                                        <Checkbox.Label>Accepting new members</Checkbox.Label>
                                                    </Checkbox.Root>
                                                    <Button type="submit" colorPalette="purple" variant="outline" loading={savingSettings}>Save settings</Button>
                                                </Stack>
                                            </form>
                                            {settingsMessage && <Text role="status">{settingsMessage}</Text>}
                                            <Box borderTopWidth="1px" paddingTop="5">
                                                <Button colorPalette="red" variant="outline" onClick={() => setDeleteOpen(true)}>
                                                    Delete group
                                                </Button>
                                            </Box>
                                        </Stack>
                                    </Tabs.Content>
                                )}
                            </Tabs.Root>
                        ) : (
                            <Stack align="start" gap="3">
                                {userToken ? (
                                    <Button
                                        colorPalette="purple"
                                        onClick={requestToJoin}
                                        loading={requesting}
                                        disabled={group.has_pending_request || !group.accepting_joins || group.enrolled_count >= group.total_spots}
                                    >
                                        {group.has_pending_request ? "Join request sent" : "Request to join"}
                                    </Button>
                                ) : (
                                    <Button asChild colorPalette="purple"><Link to="/login">Log in to request to join</Link></Button>
                                )}
                                {!group.accepting_joins && <Text color="fg.muted">This group is not accepting new members.</Text>}
                                {group.enrolled_count >= group.total_spots && <Text color="fg.muted">This group is full.</Text>}
                                {requestMessage && <Text role="status">{requestMessage}</Text>}
                            </Stack>
                        )}
                    </Stack>
                )}
            </Box>

            <CreateForumModal
                open={createForumOpen}
                groupId={groupId}
                onOpenChange={setCreateForumOpen}
                userToken={userToken}
                onCreated={fetchForums}
            />

            <Dialog.Root open={membersOpen} onOpenChange={(event) => setMembersOpen(event.open)}>
                <Dialog.Backdrop />
                <Dialog.Positioner>
                    <Dialog.Content>
                        <Dialog.Header>Group members</Dialog.Header>
                        <Dialog.CloseTrigger asChild>
                            <Button variant="ghost" aria-label="Close members dialog">
                                <Icon><CgClose /></Icon>
                            </Button>
                        </Dialog.CloseTrigger>
                        <Dialog.Body>
                            <Stack gap="3">
                                {group?.members.map((member) => (
                                    <Box key={member.id} display="flex" alignItems="center" justifyContent="space-between" gap="3">
                                        <Text>{member.username}</Text>
                                        {member.is_owner && <Badge colorPalette="purple">Owner</Badge>}
                                    </Box>
                                ))}
                            </Stack>
                        </Dialog.Body>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Dialog.Root>

            <Dialog.Root open={joinRequestOpen} onOpenChange={(event) => setJoinRequestOpen(event.open)}>
                <Dialog.Backdrop />
                <Dialog.Positioner>
                    <Dialog.Content>
                        <Dialog.Header>Join Requests</Dialog.Header>
                        <Dialog.CloseTrigger asChild>
                            <Button variant="ghost" aria-label="Close join requests dialog">
                                <Icon><CgClose /></Icon>
                            </Button>
                        </Dialog.CloseTrigger>
                        <Dialog.Body>
                            <Stack gap="3">
                                {joinRequestError && <Text role="alert" color="red.500">{joinRequestError}</Text>}
                                {joinRequests.length === 0 && !joinRequestError && (
                                    <Text color="fg.muted">No pending join requests.</Text>
                                )}
                                {joinRequests.map((request) => (
                                    <Box key={request.id} display="flex" alignItems="center" justifyContent="space-between" gap="3">
                                        <Text>{request.username}</Text>
                                        <Box display="flex" alignItems="center" gap="2">
                                            <IconButton
                                                aria-label={`Accept ${request.username}'s join request`}
                                                title="Accept request"
                                                colorPalette="green"
                                                variant="outline"
                                                rounded="full"
                                                onClick={() => handleJoinRequest(request, true)}
                                                loading={updatingRequestId === request.id}
                                                disabled={updatingRequestId !== null}
                                            >
                                                <FiCheck aria-hidden="true" />
                                            </IconButton>
                                            <IconButton
                                                aria-label={`Reject ${request.username}'s join request`}
                                                title="Reject request"
                                                colorPalette="red"
                                                variant="outline"
                                                rounded="full"
                                                onClick={() => handleJoinRequest(request, false)}
                                                loading={updatingRequestId === request.id}
                                                disabled={updatingRequestId !== null}
                                            >
                                                <CgClose aria-hidden="true" />
                                            </IconButton>
                                        </Box>
                                    </Box>
                                ))}
                            </Stack>
                        </Dialog.Body>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Dialog.Root>

            <Dialog.Root open={deleteOpen} onOpenChange={(event) => setDeleteOpen(event.open)}>
                <Dialog.Backdrop />
                <Dialog.Positioner>
                    <Dialog.Content>
                        <Dialog.Header>Delete group?</Dialog.Header>
                        <Dialog.CloseTrigger asChild>
                            <Button variant="ghost" aria-label="Close delete confirmation">
                                <Icon><CgClose /></Icon>
                            </Button>
                        </Dialog.CloseTrigger>
                        <Dialog.Body>
                            <Stack gap="4">
                                <Text>This permanently deletes the group and its membership and join-request records.</Text>
                                <Box display="flex" justifyContent="flex-end" gap="2">
                                    <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>Cancel</Button>
                                    <Button colorPalette="red" onClick={deleteGroup} loading={deleting}>Delete group</Button>
                                </Box>
                                {settingsMessage && <Text role="alert" color="red.500">{settingsMessage}</Text>}
                            </Stack>
                        </Dialog.Body>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Dialog.Root>
        </>
    );
};