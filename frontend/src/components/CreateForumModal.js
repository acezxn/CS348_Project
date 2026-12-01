import { CgClose } from "react-icons/cg";
import { useState } from "react";
import {
    Button,
    Dialog,
    Field,
    Icon,
    Input,
    Stack,
    Text,
    Textarea,
} from "@chakra-ui/react";

export const CreateForumModal = ({ open, groupId, onOpenChange, userToken, onCreated }) => {
    const [forumCreating, setForumCreating] = useState(false);
    const [forumTitle, setForumTitle] = useState("");
    const [forumDescription, setForumDescription] = useState("");
    const [forumError, setForumError] = useState("");

    const createForum = async (event) => {
        event.preventDefault();
        setForumError("");
        setForumCreating(true);
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/forums/new/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({
                    group_id: groupId,
                    title: forumTitle,
                    description: forumDescription,
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                if (typeof data.detail === "string") {
                    setForumError(data.detail || "Unable to create forum");
                }
                else if (Array.isArray(data.detail)) {
                    setForumError(
                        data.detail
                            .map((error) => {
                                const field = Array.isArray(error.loc)
                                    ? error.loc.filter((part) => typeof part === "string").join(".")
                                    : "";
                                return field ? `${field}: ${error.msg}` : error.msg;
                            })
                            .filter(Boolean)
                            .join("; ") || "Unable to create forum"
                    );
                }
                else {
                    setForumError("Unable to create forum");
                }
                return;
            }

            setForumTitle("");
            setForumDescription("");
            onOpenChange(false);
            await onCreated?.();
        } catch (error) {
            setForumError("Could not reach the server");
        } finally {
            setForumCreating(false);
        }
    };

    return (
        <Dialog.Root open={open} onOpenChange={(event) => onOpenChange(event.open)}>
            <Dialog.Backdrop />
            <Dialog.Positioner>
                <Dialog.Content maxW="5xl" width="90vw">
                    <Dialog.Header fontSize="2xl">Create New Forum</Dialog.Header>
                    <Dialog.CloseTrigger asChild>
                        <Button variant="ghost" aria-label="Close dialog">
                            <Icon><CgClose /></Icon>
                        </Button>
                    </Dialog.CloseTrigger>
                    <Dialog.Body>
                        <form onSubmit={createForum}>
                            <Stack gap="4">
                                <Field.Root required>
                                    <Field.Label>Forum title</Field.Label>
                                    <Input value={forumTitle} onChange={(event) => setForumTitle(event.target.value)} placeholder="Enter a forum name" />
                                </Field.Root>
                                <Field.Root>
                                    <Field.Label>Forum description</Field.Label>
                                    <Textarea value={forumDescription} onChange={(event) => setForumDescription(event.target.value)} placeholder="Describe your forum" />
                                </Field.Root>
                                {forumError && <Text role="alert" color="red.500">{forumError}</Text>}
                                <Button type="submit" loading={forumCreating}>Create forum</Button>
                            </Stack>
                        </form>
                    </Dialog.Body>
                </Dialog.Content>
            </Dialog.Positioner>
        </Dialog.Root>
    );
};
