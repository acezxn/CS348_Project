import { Box, Button, Field, Input, Menu, NativeSelect, Portal, Stack, Text, Badge } from "@chakra-ui/react";
import { FiFilter } from "react-icons/fi"
import { useState, useEffect } from "react";
import { Link as RouterLink } from "react-router-dom";
import useCookie from "react-use-cookie";
import { Navbar } from "../components/Navbar";
import { CreateGroupModal } from "../components/CreateGroupModal";
import { GroupCategoriesCloud } from "../components/GroupCategoriesCloud";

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
    const [groupCategories, setGroupCategories] = useState([]);
    const [categoryQuery, setCategoryQuery] = useState("");
    const [categorySuggestions, setCategorySuggestions] = useState([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [categoriesVersion, setCategoriesVersion] = useState(0);

    // Fetch group list with filters applied
    const fetchGroups = async () => {
        const query = new URLSearchParams({
            max_results: maxResults,
            pagination: String(currentPage),
            order_by: orderBy,
            order_direction: orderDirection,
        });
        groupCategories.forEach((category) => query.append("tags", category));
        const pageQuery = new URLSearchParams({
            max_results: maxResults,
            filter_by: searchField,
            filter_value: searchQuery,
        });
        groupCategories.forEach((category) => pageQuery.append("tags", category));
        const [groupsResponse, pagesResponse] = await Promise.all([
            fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/list/?${query}&filter_by=${searchField}&filter_value=${searchQuery}`),
            fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/list/pages?${pageQuery}`),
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

    // Fetch groups when search is triggered
    const handleSearch = () => {
        fetchGroups();
    }

    // Add category to the filter list
    const addCategory = (categoryName) => {
        const category = categoryName.trim();
        if (category && !groupCategories.some((selected) => selected.toLowerCase() === category.toLowerCase())) {
            setGroupCategories((selected) => [...selected, category]);
            setCurrentPage(1);
        }
        setCategoryQuery("");
    };

    useEffect(() => {
        fetchGroups();
    }, [maxResults, orderBy, orderDirection, currentPage, groupCategories]);

    // Trigger a lookup of existing tags based on the category query
    useEffect(() => {
        const search = categoryQuery.trim();
        if (!search) {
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
    }, [categoryQuery]);

    return (
        <>
            <Navbar />
            <Box maxW="6xl" marginX="auto" paddingX={{ base: "4", md: "6" }} paddingY="6">
                <GroupCategoriesCloud
                    selectedCategories={groupCategories}
                    refreshKey={categoriesVersion}
                    onSelectCategory={(category) => {
                        setGroupCategories((selected) => selected.length === 1 && selected[0] === category ? [] : [category]);
                        setCurrentPage(1);
                        setOrderBy("enrolled_count");
                        setOrderDirection("desc");
                    }}
                />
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
                                            <Field.Root>
                                                <Field.Label>Categories</Field.Label>
                                                <Input value={categoryQuery} onChange={(event) => setCategoryQuery(event.target.value)} />
                                                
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
                                                    </Box>
                                                )}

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
                                {group.categories?.length > 0 && (
                                    <Text fontSize="sm" color="fg.muted">Categories: {group.categories.join(", ")}</Text>
                                )}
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
            <CreateGroupModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                userToken={userToken}
                onCreated={() => {
                    fetchGroups();
                    setCategoriesVersion((version) => version + 1);
                }}
            />
        </>
    )
}