import { useCallback, useEffect, useState } from "react";
import useCookie from "react-use-cookie";
import { jwtDecode } from "jwt-decode";
import { Box, Button, Field, Heading, IconButton, Stack, Text, Textarea, Input } from "@chakra-ui/react";
import { FiChevronDown, FiChevronUp, FiEdit2, FiTrash2 } from "react-icons/fi";

const backendUrl = process.env.REACT_APP_BACKEND_URL;

const formatDate = (value) => {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

const getErrorMessage = async (response, fallback) => {
    const data = await response.json().catch(() => ({}));

    if (typeof data.detail === "string") return data.detail;
    if (Array.isArray(data.detail)) {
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

export const ForumCard = ({ id: forumId, groupId: groupId }) => {
    const [expanded, setExpanded] = useState(false);
    const [userToken] = useCookie("user_token", "");
    const [userId, setUserId] = useState(null);
    const [forum, setForum] = useState(null);
    const [forumComments, setForumComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [commentMessage, setCommentMessage] = useState("");
    const [commentError, setCommentError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const [deleting, setDeleting] = useState(false);
    const [deleted, setDeleted] = useState(false);
    const [editingForumId, setEditingForumId] = useState(null);
    const [editedForumTitle, setEditedForumTitle] = useState("");
    const [editedForumDescription, setEditedForumDescription] = useState("");
    const [editForumError, setEditForumError] = useState("");
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editedCommentMessage, setEditedCommentMessage] = useState("");
    const [savingComment, setSavingComment] = useState(false);
    const [editCommentError, setEditCommentError] = useState("");

    const fetchForum = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const requestOptions = userToken ? { headers: { Authorization: `Bearer ${userToken}` } } : undefined;
            const [forumResponse, commentsResponse] = await Promise.all([
                fetch(`${backendUrl}/api/forums/${forumId}`, requestOptions),
                fetch(`${backendUrl}/api/forums/${forumId}/comments`, requestOptions),
            ]);

            if (!forumResponse.ok) {
                throw new Error(await getErrorMessage(forumResponse, "Unable to load this forum"));
            }

            const forumData = await forumResponse.json();
            setForum(forumData);

            if (commentsResponse.ok) {
                const commentsData = await commentsResponse.json();
                setForumComments(Array.isArray(commentsData) ? commentsData : []);
            } else if (commentsResponse.status === 404) {
                setForumComments([]);
            } else {
                throw new Error(await getErrorMessage(commentsResponse, "Unable to load comments"));
            }
        } catch (fetchError) {
            setError(fetchError.message || "Could not reach the server");
        } finally {
            setLoading(false);
        }
    }, [forumId, userToken]);

    useEffect(() => {
        fetchForum();
    }, [fetchForum]);

    useEffect(() => {
        if (userToken) {
            try {
                const decoded = jwtDecode(userToken);
                setUserId(Number(decoded?.sub) || null);
            } catch {
                setUserId(null);
            }
        }
    }, [userToken]);

    const saveForum = async () => {
        setEditForumError("");
        try {
            const response = await fetch(`${backendUrl}/api/forums/${forumId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({
                    group_id: groupId,
                    title: editedForumTitle,
                    description: editedForumDescription,
                }),
            });

            if (!response.ok) {
                setEditForumError(await getErrorMessage(response, "Unable to update forum"));
                return;
            }

            const updatedForum = await response.json();
            setForum((currentForum) => ({ ...currentForum, ...updatedForum }));
            setEditingForumId(null);
        } catch (fetchError) {
            setEditForumError(fetchError.message || "Could not reach the server");
        }
    };

    const deleteForum = async () => {
        if (!window.confirm("Delete this forum and all its comments?")) return;

        setDeleteError("");
        setDeleting(true);
        try {
            const response = await fetch(`${backendUrl}/api/forums/delete/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({ id: forumId }),
            });

            if (!response.ok) {
                setDeleteError(await getErrorMessage(response, "Unable to delete forum"));
                return;
            }

            setDeleted(true);
        } catch (fetchError) {
            setDeleteError(fetchError.message || "Could not reach the server");
        } finally {
            setDeleting(false);
        }
    };

    const deleteForumComment = async (commentId) => {
        if (!window.confirm("Delete this comment?")) return;

        setDeleteError("");
        setDeleting(true);
        try {
            const response = await fetch(`${backendUrl}/api/forums/comment/delete/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({ id: commentId }),
            });

            if (!response.ok) {
                setDeleteError(await getErrorMessage(response, "Unable to delete comment"));
                return;
            }

            setForumComments((comments) => comments.filter((comment) => comment.id !== commentId));
        } catch (fetchError) {
            setDeleteError(fetchError.message || "Could not reach the server");
        } finally {
            setDeleting(false);
        }
    };

    const saveForumComment = async (event, commentId) => {
        event.preventDefault();
        const message = editedCommentMessage.trim();
        if (!message) return;

        setEditCommentError("");
        setSavingComment(true);
        try {
            const response = await fetch(`${backendUrl}/api/forums/${forumId}/comments/${commentId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({ message }),
            });

            if (!response.ok) {
                setEditCommentError(await getErrorMessage(response, "Unable to update comment"));
                return;
            }

            const updatedComment = await response.json();
            setForumComments((comments) => comments.map((comment) => (
                comment.id === commentId ? updatedComment : comment
            )));
            setEditingCommentId(null);
            setEditedCommentMessage("");
        } catch (fetchError) {
            setEditCommentError(fetchError.message || "Could not reach the server");
        } finally {
            setSavingComment(false);
        }
    };

    const createComment = async (event) => {
        event.preventDefault();
        setCommentError("");
        setSubmitting(true);
        try {
            const response = await fetch(`${backendUrl}/api/forums/comment/new/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({ message: commentMessage.trim(), forum_id: forumId }),
            });

            if (!response.ok) {
                setCommentError(await getErrorMessage(response, "Unable to post comment"));
                return;
            }

            const createdComment = await response.json();
            setForumComments((comments) => [...comments, createdComment]);
            setCommentMessage("");
        } catch (fetchError) {
            setCommentError(fetchError.message || "Could not reach the server");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <Box borderWidth="1px" borderRadius="md" padding="5"><Text>Loading forum...</Text></Box>;
    }

    if (error || !forum) {
        return <Box borderWidth="1px" borderRadius="md" padding="5"><Text role="alert" color="red.500">{error || "Forum not found"}</Text></Box>;
    }

    if (deleted) return null;

    return (
        <Box borderWidth="1px" borderRadius="md" padding={{ base: "4", md: "5" }}>
            <Stack gap="5">
                <Stack gap="2">
                    <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" columnGap="4" rowGap="1">
                        <Text fontSize="sm" color="fg.muted">
                            From {forum.author_username || "Unknown author"}
                        </Text>
                        <Text fontSize="sm" color="fg.muted" textAlign="right" marginLeft="auto">
                            {formatDate(forum.created_at)}
                        </Text>
                    </Box>
                    <Box display="flex" alignItems="center" justifyContent="space-between" gap="3">
                        <Heading size="md" minW="0" lineHeight="short">{forum.title}</Heading>
                        <Box display="flex" alignItems="center" gap="1" flexShrink="0">
                            {Number(forum.author_user_id) === userId && (
                                <>
                                    <IconButton
                                        variant="ghost"
                                        size="sm"
                                        aria-label="Edit forum"
                                        title="Edit forum"
                                        onClick={() => {
                                            setEditingForumId(forum.id);
                                            setEditedForumTitle(forum.title || "");
                                            setEditedForumDescription(forum.description || "");
                                            setEditForumError("");
                                        }}
                                    >
                                        <FiEdit2 />
                                    </IconButton>
                                    <IconButton
                                        variant="ghost"
                                        size="sm"
                                        aria-label="Delete forum"
                                        title="Delete forum"
                                        loading={deleting}
                                        onClick={deleteForum}
                                    >
                                        <FiTrash2 />
                                    </IconButton>
                                </>
                            )}
                            <IconButton
                                variant="ghost"
                                size="sm"
                                aria-label={expanded ? "Collapse forum" : "Expand forum"}
                                aria-expanded={expanded}
                                onClick={() => setExpanded((isExpanded) => !isExpanded)}
                            >
                                {expanded ? <FiChevronUp /> : <FiChevronDown />}
                            </IconButton>
                        </Box>
                    </Box>
                    {deleteError && <Text role="alert" color="red.500">{deleteError}</Text>}
                    {
                        editingForumId === forum.id ? (
                            <Box borderWidth="1px" borderRadius="md" padding="4" marginBottom="4">
                                <Input
                                    placeholder="Title"
                                    value={editedForumTitle}
                                    onChange={(e) => setEditedForumTitle(e.target.value)}
                                    marginBottom="2"
                                />
                                <Textarea
                                    placeholder="Description"
                                    value={editedForumDescription}
                                    onChange={(e) => setEditedForumDescription(e.target.value)}
                                    marginBottom="2"
                                />
                                {editForumError && <Text role="alert" color="red.500">{editForumError}</Text>}
                                <Button onClick={saveForum} marginRight="2">Save</Button>
                                <Button onClick={() => setEditingForumId(null)}>Cancel</Button>
                            </Box>
                        ) : (
                            <Text color="fg.muted" lineHeight="tall">{forum.description || "No description provided."}</Text>
                        )
                    }
                </Stack>

                {
                    expanded && (
                        <>
                            <Box borderTopWidth="1px" paddingTop="5">
                                <Heading size="sm" marginBottom="4">Comments ({forumComments.length})</Heading>
                                {forumComments.length ? (
                                    <Stack gap="3">
                                        {forumComments.map((comment) => (
                                            <Box key={comment.id} borderLeftWidth="2px" paddingLeft="4">
                                                <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" columnGap="4" rowGap="1" marginTop="2">
                                                    <Text fontSize="sm" color="fg.muted">
                                                        From {comment.author_username || "Unknown author"}
                                                    </Text>
                                                    {Number(comment.author_user_id) === userId && (
                                                        <Box display="flex" alignItems="center" gap="1">
                                                            <IconButton
                                                                variant="ghost"
                                                                size="sm"
                                                                aria-label="Edit comment"
                                                                title="Edit comment"
                                                                onClick={() => {
                                                                    setEditingCommentId(comment.id);
                                                                    setEditedCommentMessage(comment.message || "");
                                                                    setEditCommentError("");
                                                                }}
                                                            >
                                                                <FiEdit2 />
                                                            </IconButton>
                                                            <IconButton
                                                                variant="ghost"
                                                                size="sm"
                                                                aria-label="Delete comment"
                                                                title="Delete comment"
                                                                loading={deleting}
                                                                onClick={() => deleteForumComment(comment.id)}
                                                            >
                                                                <FiTrash2 />
                                                            </IconButton>
                                                        </Box>
                                                    )}
                                                    <Text fontSize="sm" color="fg.muted" textAlign="right" marginLeft="auto">
                                                        {formatDate(comment.created_at)}
                                                    </Text>
                                                </Box>
                                                {editingCommentId === comment.id ? (
                                                    <form onSubmit={(event) => saveForumComment(event, comment.id)}>
                                                        <Stack gap="2" marginTop="2">
                                                            <Textarea
                                                                value={editedCommentMessage}
                                                                onChange={(event) => setEditedCommentMessage(event.target.value)}
                                                                maxLength={2000}
                                                                aria-label="Edit comment"
                                                            />
                                                            {editCommentError && <Text role="alert" color="red.500">{editCommentError}</Text>}
                                                            <Box display="flex" gap="2">
                                                                <Button type="submit" size="sm" loading={savingComment} disabled={!editedCommentMessage.trim()}>
                                                                    Save
                                                                </Button>
                                                                <Button type="button" size="sm" variant="outline" disabled={savingComment} onClick={() => {
                                                                    setEditingCommentId(null);
                                                                    setEditCommentError("");
                                                                }}>
                                                                    Cancel
                                                                </Button>
                                                            </Box>
                                                        </Stack>
                                                    </form>
                                                ) : (
                                                    <Text>{comment.message || ""}</Text>
                                                )}
                                            </Box>
                                        ))}
                                    </Stack>
                                ) : (
                                    <Text color="fg.muted">No comments yet.</Text>
                                )}
                            </Box>

                            {userToken ? (
                                <form onSubmit={createComment}>
                                    <Stack gap="4">
                                        <Field.Root required>
                                            <Field.Label>Add a comment</Field.Label>
                                            <Textarea
                                                value={commentMessage}
                                                onChange={(event) => setCommentMessage(event.target.value)}
                                                maxLength={2000}
                                                placeholder="Write a comment"
                                            />
                                        </Field.Root>
                                        {commentError && <Text role="alert" color="red.500">{commentError}</Text>}
                                        <Box>
                                            <Button type="submit" loading={submitting} disabled={!commentMessage.trim()}>
                                                Post comment
                                            </Button>
                                        </Box>
                                    </Stack>
                                </form>
                            ) : (
                                <Text color="fg.muted">Log in to add a comment.</Text>
                            )}
                        </>
                    )
                }
            </Stack>
        </Box>
    );
};