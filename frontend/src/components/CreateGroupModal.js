import { useEffect, useState } from "react";
import {
    Badge,
    Box,
    Button,
    Checkbox,
    Dialog,
    Field,
    Icon,
    Input,
    Stack,
    Textarea,
} from "@chakra-ui/react";
import { CgClose } from "react-icons/cg";

export const CreateGroupModal = ({ open, onOpenChange, userToken, onCreated }) => {
    const [groupCreating, setGroupCreating] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [groupDescription, setGroupDescription] = useState("");
    const [totalSpots, setTotalSpots] = useState(1);
    const [groupIdeaTitle, setGroupIdeaTitle] = useState("");
    const [groupIdeaDescription, setGroupIdeaDescription] = useState("");
    const [groupAcceptingJoins, setGroupAcceptingJoins] = useState(true);
    const [groupCategories, setGroupCategories] = useState([]);
    const [categoryQuery, setCategoryQuery] = useState("");
    const [categorySuggestions, setCategorySuggestions] = useState([]);

    // Trigger a lookup of tags based on the category query
    useEffect(() => {
        const search = categoryQuery.trim();
        if (!open || !search) {
            setCategorySuggestions([]);
            return undefined;
        }

        let active = true;
        const timeoutId = setTimeout(async () => {
            try {
                const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/search/`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ keyword: search }),
                });
                const data = response.ok ? await response.json() : [];
                if (active) setCategorySuggestions(Array.isArray(data) ? data : []);
            } catch (error) {
                if (active) setCategorySuggestions([]);
            }
        }, 200);

        return () => {
            active = false;
            clearTimeout(timeoutId);
        };
    }, [categoryQuery, open]);

    // Add category to the list
    const addCategory = (categoryName) => {
        const category = categoryName.trim();
        if (category && !groupCategories.some((selected) => selected.toLowerCase() === category.toLowerCase())) {
            setGroupCategories((selected) => [...selected, category]);
        }
        setCategoryQuery("");
    };

    // Send request to create group
    const createGroup = async () => {
        setGroupCreating(true);
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/new/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`,
                },
                body: JSON.stringify({
                    name: groupName,
                    description: groupDescription,
                    total_spots: Number(totalSpots),
                    idea_title: groupIdeaTitle,
                    idea_description: groupIdeaDescription,
                    accepting_joins: groupAcceptingJoins,
                    tags: groupCategories,
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                if (typeof data.detail === "string") {
                    alert(data.detail || "Failed to create group");
                }
                else if (Array.isArray(data.detail)) {
                    alert(
                        data.detail
                            .map((error) => {
                                const field = Array.isArray(error.loc)
                                    ? error.loc.filter((part) => typeof part === "string").join(".")
                                    : "";
                                return field ? `${field}: ${error.msg}` : error.msg;
                            })
                            .filter(Boolean)
                            .join("; ") || "Failed to create group"
                    );
                }
                else {
                    alert("Failed to create group");
                }
                return;
            }

            setGroupName("");
            setGroupDescription("");
            setTotalSpots(1);
            setGroupIdeaTitle("");
            setGroupIdeaDescription("");
            setGroupAcceptingJoins(true);
            setGroupCategories([]);
            setCategoryQuery("");
            onOpenChange(false);
            onCreated?.();
        } catch (error) {
            alert("Could not reach the server");
        } finally {
            setGroupCreating(false);
        }
    };

    return (
        <Dialog.Root open={open} onOpenChange={(event) => onOpenChange(event.open)}>
            <Dialog.Backdrop />
            <Dialog.Positioner>
                <Dialog.Content maxW="5xl" width="90vw">
                    <Dialog.Header fontSize="2xl">Create New Group</Dialog.Header>
                    <Dialog.CloseTrigger asChild>
                        <Button variant="ghost" aria-label="Close dialog">
                            <Icon><CgClose /></Icon>
                        </Button>
                    </Dialog.CloseTrigger>
                    <Dialog.Body>
                        <Stack gap="4">
                            <Field.Root required>
                                <Field.Label>Group name</Field.Label>
                                <Input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="Enter a group name" />
                            </Field.Root>
                            <Field.Root>
                                <Field.Label>Group description</Field.Label>
                                <Textarea value={groupDescription} onChange={(event) => setGroupDescription(event.target.value)} placeholder="Describe your group" />
                            </Field.Root>
                            <Field.Root required>
                                <Field.Label>Total spots</Field.Label>
                                <Input type="number" min="1" value={totalSpots} onChange={(event) => setTotalSpots(event.target.value)} />
                            </Field.Root>
                            <Field.Root required>
                                <Field.Label>Idea title</Field.Label>
                                <Input value={groupIdeaTitle} onChange={(event) => setGroupIdeaTitle(event.target.value)} placeholder="What are you building?" />
                            </Field.Root>
                            <Field.Root required>
                                <Field.Label>Idea description</Field.Label>
                                <Textarea value={groupIdeaDescription} onChange={(event) => setGroupIdeaDescription(event.target.value)} placeholder="Describe the project idea" />
                            </Field.Root>
                            <Field.Root>
                                <Field.Label>Categories</Field.Label>
                                <Box position="relative">
                                    <Input
                                        value={categoryQuery}
                                        onChange={(event) => setCategoryQuery(event.target.value)}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter" && categoryQuery.trim()) {
                                                event.preventDefault();
                                                const exactMatch = categorySuggestions.find(
                                                    (category) => category.toLowerCase() === categoryQuery.trim().toLowerCase()
                                                );
                                                addCategory(exactMatch || categoryQuery);
                                            }
                                        }}
                                        placeholder="Search or create a category"
                                        autoComplete="off"
                                    />
                                    {/* display category suggestions */}
                                    {categoryQuery.trim() && (
                                        <Box
                                            position="absolute"
                                            top="calc(100% + 4px)"
                                            left="0"
                                            right="0"
                                            zIndex="dropdown"
                                            borderWidth="1px"
                                            borderRadius="md"
                                            bg="bg.panel"
                                            shadow="md"
                                            padding="1"
                                        >
                                            {categorySuggestions.map((category) => (
                                                <Button
                                                    key={category}
                                                    variant="ghost"
                                                    width="100%"
                                                    justifyContent="flex-start"
                                                    onClick={() => addCategory(category)}
                                                >
                                                    {category}
                                                </Button>
                                            ))}
                                            {!categorySuggestions.some((category) => category.toLowerCase() === categoryQuery.trim().toLowerCase()) && (
                                                <Button variant="ghost" width="100%" justifyContent="flex-start" onClick={() => addCategory(categoryQuery)}>
                                                    Create new category: {categoryQuery.trim()}
                                                </Button>
                                            )}
                                        </Box>
                                    )}
                                </Box>
                                <Field.HelperText>Select an existing category or create a new one.</Field.HelperText>
                                
                                {/* display selected categories */}
                                {groupCategories.length > 0 && (
                                    <Box display="flex" flexWrap="wrap" gap="2" marginTop="2">
                                        {groupCategories.map((category) => (
                                            <Badge key={category} display="inline-flex" alignItems="center" gap="1" paddingX="2" paddingY="1">
                                                {category}
                                                <Button
                                                    size="xs"
                                                    variant="ghost"
                                                    aria-label={`Remove ${category}`}
                                                    onClick={() => setGroupCategories((selected) => selected.filter((item) => item !== category))}
                                                >
                                                    ×
                                                </Button>
                                            </Badge>
                                        ))}
                                    </Box>
                                )}
                            </Field.Root>
                            <Checkbox.Root checked={groupAcceptingJoins} onCheckedChange={(event) => setGroupAcceptingJoins(!!event.checked)}>
                                <Checkbox.HiddenInput />
                                <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                                <Checkbox.Label>Accepting new members</Checkbox.Label>
                            </Checkbox.Root>
                            <Button onClick={createGroup} loading={groupCreating}>Create Group</Button>
                        </Stack>
                    </Dialog.Body>
                </Dialog.Content>
            </Dialog.Positioner>
        </Dialog.Root>
    );
};
