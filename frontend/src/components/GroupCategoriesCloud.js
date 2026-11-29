import { Box, Button, Text } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import WordCloud from "react-d3-cloud";
import { useColorModeValue } from "./ui/color-mode";

// A word cloud of group categories
export const GroupCategoriesCloud = ({ selectedCategories, onSelectCategory, refreshKey }) => {
    const [categories, setCategories] = useState([]);
    const [state, setState] = useState("loading");
    const [width, setWidth] = useState(0);
    const containerRef = useRef(null);
    const wordColor = useColorModeValue("#236f71", "#83d8c6");
    const selectedColor = useColorModeValue("#a33125", "#ffab8f");

    // Initializes resize observer to resize container dynamically
    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    // Loads trending categories from the backend API per refresh
    useEffect(() => {
        const controller = new AbortController();
        const loadCategories = async () => {
            try {
                const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/groups/trending-categories/`, {
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error("Unable to load categories");
                const data = await response.json();
                setCategories(data.map(({ category, total_enrolled }) => ({ text: category, value: total_enrolled })));
                setState("loaded");
            } catch (error) {
                if (error.name !== "AbortError") setState("error");
            }
        };
        loadCategories();
        return () => controller.abort();
    }, [refreshKey]);

    const maxEnrollment = Math.max(1, ...categories.map((category) => category.value));

    return (
        <Box as="section" aria-labelledby="trending-categories-title" marginBottom="8">
            <Text id="trending-categories-title" fontSize="xl" fontWeight="semibold">Trending Categories</Text>
            {state === "loading" && <Text color="fg.muted">Loading categories...</Text>}
            {state === "error" && <Text color="fg.muted">Unable to load categories.</Text>}
            {state === "loaded" && categories.length === 0 && <Text color="fg.muted">No categories available.</Text>}
            
            {/* Word cloud container */}
            <Box ref={containerRef} css={{ "& svg": { width: "100%", maxHeight: "260px" }, "& svg text": { cursor: "pointer" } }}>
                {state === "loaded" && categories.length > 0 && width > 0 && (
                    <WordCloud
                        data={categories}
                        width={width}
                        height={220}
                        font="sans-serif"
                        fontWeight="600"
                        fontSize={(word) => Math.min(20 + 30 * Math.sqrt(word.value / maxEnrollment), (width - 16) / Math.max(word.text.length, 1))}
                        rotate={() => 0}
                        padding={4}
                        fill={(word) => selectedCategories.includes(word.text) ? selectedColor : wordColor}
                        onWordClick={(_, word) => onSelectCategory(word.text)}
                    />
                )}
            </Box>

            {/* A horizontal list of group category buttons */}
            {state === "loaded" && categories.length > 0 && (
                <Box display="flex" flexWrap="wrap" gap="2">
                    {categories.map((category) => (
                        <Button
                            key={category.text}
                            size="sm"
                            variant={selectedCategories.includes(category.text) ? "solid" : "outline"}
                            aria-pressed={selectedCategories.includes(category.text)}
                            onClick={() => onSelectCategory(category.text)}
                        >
                            {category.text} ({category.value})
                        </Button>
                    ))}
                </Box>
            )}
        </Box>
    );
};