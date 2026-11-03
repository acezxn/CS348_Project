import { Box, Button, Checkbox, Dialog, Field, Icon, Input, Menu, NativeSelect, Portal, Stack, Text, Textarea } from "@chakra-ui/react";
import { CgClose } from "react-icons/cg";
import { FiFilter } from "react-icons/fi"
import { useState, useEffect } from "react";
import { Link as RouterLink } from "react-router-dom";
import useCookie from "react-use-cookie";
import { Navbar } from "../components/Navbar";

export const Home = () => {
    const [userToken] = useCookie('user_token', '');
    const [groups, setGroups] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchField, setSearchField] = useState("name");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [maxResults, setMaxResults] = useState("10");
    const [orderBy, setOrderBy] = useState("enrolled_count");
    const [orderDirection, setOrderDirection] = useState("desc");
    const [groupCreating, setGroupCreating] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [groupDescription, setGroupDescription] = useState("");
    const [totalSpots, setTotalSpots] = useState(1);
    const [groupIdeaTitle, setGroupIdeaTitle] = useState("");
    const [groupIdeaDescription, setGroupIdeaDescription] = useState("");
    const [groupAcceptingJoins, setGroupAcceptingJoins] = useState(true);

    const createGroup = async () => {
        setGroupCreating(true);
        try {
            const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/new/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${userToken}`
                },
                body: JSON.stringify({
                    name: groupName,
                    description: groupDescription,
                    total_spots: Number(totalSpots),
                    idea_title: groupIdeaTitle,
                    idea_description: groupIdeaDescription,
                    accepting_joins: groupAcceptingJoins
                })
            });
            const data = await response.json();
            if (!response.ok) {
                alert(data.detail || "Failed to create group");
                return;
            }
            setModalOpen(false);
            setGroupName("");
            setGroupDescription("");
            setTotalSpots(1);
            setGroupIdeaTitle("");
            setGroupIdeaDescription("");
            setGroupAcceptingJoins(true);
            fetchGroups();
        } catch (error) {
            alert("Could not reach the server");
        } finally {
            setGroupCreating(false);
        }
    }

    const fetchGroups = async () => {
        const query = new URLSearchParams({
            max_results: maxResults,
            pagination: String(currentPage),
            order_by: orderBy,
            order_direction: orderDirection,
        });
        const [groupsResponse, pagesResponse] = await Promise.all([
            fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/list/?${query}&filter_by=${searchField}&filter_value=${searchQuery}`),
            fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/list/pages?max_results=${maxResults}&filter_by=${searchField}&filter_value=${searchQuery}`),
        ]);
        if (!groupsResponse.ok) {
            setGroups([]);
            return;
        }
        const data = await groupsResponse.json();
        setGroups(Array.isArray(data) ? data : []);
        if (pagesResponse.ok) {
            const pageData = await pagesResponse.json();
            setTotalPages(Math.max(1, pageData.total_pages || 1));
        }
    }

    const handleSearch = () => {
        fetchGroups();
    }

    useEffect(() => {
        fetchGroups();
    }, [maxResults, orderBy, orderDirection, currentPage]);

    return (
        <>
            <Navbar />
            <Box maxW="6xl" marginX="auto" paddingX={{ base: "4", md: "6" }} paddingY="6">
                <Box display="flex" alignItems="center" justifyContent="space-between" marginBottom="5">
                    <Text fontSize="2xl" fontWeight="semibold">Trending Groups</Text>
                    <Box display="flex" alignItems="center" gap="2">
                        <Menu.Root>
                            <Menu.Trigger asChild>
                                <Button variant="outline">
                                    <FiFilter aria-hidden="true" />
                                    Filters
                                </Button>
                            </Menu.Trigger>
                            <Portal>
                                <Menu.Positioner>
                                    <Menu.Content minW="xs" padding="4">
                                        <Stack gap="4">
                                            <Field.Root>
                                                <Field.Label>Sort by</Field.Label>
                                                <NativeSelect.Root>
                                                    <NativeSelect.Field value={orderBy} onChange={(event) => {
                                                        setOrderBy(event.target.value);
                                                        setCurrentPage(1);
                                                    }}>
                                                        <option value="enrolled_count">Popularity</option>
                                                        <option value="created_at">Created date</option>
                                                    </NativeSelect.Field>
                                                    <NativeSelect.Indicator />
                                                </NativeSelect.Root>
                                            </Field.Root>
                                            <Field.Root>
                                                <Field.Label>Direction</Field.Label>
                                                <NativeSelect.Root>
                                                    <NativeSelect.Field value={orderDirection} onChange={(event) => {
                                                        setOrderDirection(event.target.value);
                                                        setCurrentPage(1);
                                                    }}>
                                                        <option value="desc">Descending</option>
                                                        <option value="asc">Ascending</option>
                                                    </NativeSelect.Field>
                                                    <NativeSelect.Indicator />
                                                </NativeSelect.Root>
                                            </Field.Root>
                                            <Field.Root>
                                                <Field.Label>Groups per page</Field.Label>
                                                <NativeSelect.Root>
                                                    <NativeSelect.Field value={maxResults} onChange={(event) => {
                                                        setMaxResults(event.target.value);
                                                        setCurrentPage(1);
                                                    }}>
                                                        <option value="5">5</option>
                                                        <option value="10">10</option>
                                                        <option value="25">25</option>
                                                        <option value="50">50</option>
                                                    </NativeSelect.Field>
                                                    <NativeSelect.Indicator />
                                                </NativeSelect.Root>
                                            </Field.Root>
                                        </Stack>
                                    </Menu.Content>
                                </Menu.Positioner>
                            </Portal>
                        </Menu.Root>
                        {userToken && (
                            <Button colorPalette="purple" variant="outline" onClick={() => setModalOpen(true)}>
                                Create new group
                            </Button>
                        )}
                    </Box>
                </Box>
                <Box marginTop="4" display="flex" justifyContent="center" gap="2">
                    <Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search..." />
                    <NativeSelect.Root width="140px" flexShrink={0}>
                        <NativeSelect.Field value={searchField} onChange={(event) => setSearchField(event.target.value)}>
                            <option value="name">Name</option>
                            <option value="idea_title">Idea Title</option>
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                    </NativeSelect.Root>
                    <Button onClick={handleSearch}>Search</Button>
                </Box>
                <Box as="ul" listStyle="none" margin="0" padding="0" borderTopWidth="1px">
                    {groups.map((group) => (
                        <Box
                            as="li"
                            key={group.id}
                            display="grid"
                            gridTemplateColumns={{ base: "1fr", md: "minmax(0, 1fr) auto" }}
                            alignItems="center"
                            gap={{ base: "3", md: "8" }}
                            paddingY="5"
                            borderBottomWidth="1px"
                        >
                            <Stack gap="1" minW="0">
                                <Text fontSize="lg" fontWeight="semibold">
                                    <RouterLink to={`/groups/${group.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                                        {group.name}
                                    </RouterLink>
                                </Text>
                                <Text fontSize="sm" fontWeight="medium">{group.idea_title || "Untitled idea"}</Text>
                            </Stack>
                            <Box
                                display="grid"
                                gridTemplateColumns={{ base: "repeat(2, minmax(0, 1fr))", md: "repeat(3, auto)" }}
                                gapX="6"
                                gapY="2"
                            >
                                <Stack gap="0">
                                    <Text fontSize="xs" color="fg.muted">Created</Text>
                                    <Text fontSize="sm">{new Date(group.created_at).toLocaleDateString()}</Text>
                                </Stack>
                                <Stack gap="0">
                                    <Text fontSize="xs" color="fg.muted">Total spots</Text>
                                    <Text fontSize="sm">{group.total_spots}</Text>
                                </Stack>
                                <Stack gap="0">
                                    <Text fontSize="xs" color="fg.muted">Enrolled</Text>
                                    <Text fontSize="sm">{group.enrolled_count}</Text>
                                </Stack>
                            </Box>
                        </Box>
                    ))}
                    {groups.length === 0 && (
                        <Box as="li" paddingY="8" textAlign="center">
                            <Text color="fg.muted">No groups found.</Text>
                        </Box>
                    )}
                </Box>
                <Box display="flex" alignItems="center" justifyContent="center" gap="4" marginTop="5">
                    <Button
                        variant="outline"
                        onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                        disabled={currentPage <= 1}
                    >
                        Previous
                    </Button>
                    <Text>Page {currentPage} of {totalPages}</Text>
                    <Button
                        variant="outline"
                        onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                        disabled={currentPage >= totalPages}
                    >
                        Next
                    </Button>
                </Box>
            </Box>
            <Dialog.Root open={modalOpen} onOpenChange={(event) => setModalOpen(event.open)}>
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
        </>
    )
}