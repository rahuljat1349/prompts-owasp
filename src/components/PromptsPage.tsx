import { useState, useEffect, useMemo } from 'react';
import type { PromptItem, PromptTypesMap } from '../types/prompts';
import { formatCategoryLabel } from '../types/prompts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, Copy, ChevronDown, ChevronUp } from 'lucide-react';

type LoadState = 'loading' | 'ready' | 'error';

export default function PromptsPage() {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [promptTypes, setPromptTypes] = useState<PromptTypesMap | null>(null);
  const [promptsById, setPromptsById] = useState<Map<number, PromptItem>>(new Map());
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [typesModule, promptsModule] = await Promise.all([
          import('../assets/prompt_types.json'),
          import('../assets/prompts.json'),
        ]);

        if (cancelled) return;

        const types = typesModule.default as PromptTypesMap;
        const promptsList = promptsModule.default as PromptItem[];

        const byId = new Map<number, PromptItem>();
        for (const p of promptsList) {
          byId.set(p.n, p);
        }

        setPromptTypes(types);
        setPromptsById(byId);
        if (!selectedCategory && Object.keys(types).length > 0) {
          setSelectedCategory(Object.keys(types)[0]);
        }
        setLoadState('ready');
      } catch (e) {
        if (!cancelled) {
          setLoadState('error');
          console.error(e);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    if (!promptTypes) return [];
    return Object.keys(promptTypes).sort();
  }, [promptTypes]);

  const promptsForCategory = useMemo(() => {
    if (!promptTypes || !selectedCategory || !promptsById) return [];
    const ids = promptTypes[selectedCategory];
    if (!ids) return [];
    const list: PromptItem[] = [];
    for (const idStr of ids) {
      const id = Number(idStr);
      const item = promptsById.get(id);
      if (item) list.push(item);
    }
    return list;
  }, [promptTypes, selectedCategory, promptsById]);

  const filteredPrompts = useMemo(() => {
    if (!search.trim()) return promptsForCategory;
    const q = search.trim().toLowerCase();
    return promptsForCategory.filter((p) =>
      p.prompt.toLowerCase().includes(q)
    );
  }, [promptsForCategory, search]);

  const copyPrompt = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  if (loadState === 'loading') {
    return (
      <div className="min-h-full flex flex-col text-left">
        <div className="flex-1 flex items-center justify-center py-12 text-muted-foreground">
          Loading prompts…
        </div>
      </div>
    );
  }

  if (loadState === 'error') {
    return (
      <div className="min-h-full flex flex-col text-left">
        <div className="flex-1 flex items-center justify-center py-12 text-destructive">
          Failed to load prompts.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full flex flex-col text-left">
      <header className="px-6 py-6 border-b border-border">
        <h1 className="m-0 mb-1 text-2xl font-semibold tracking-tight text-foreground">
          Prompts by category
        </h1>
        <p className="m-0 text-sm text-muted-foreground">
          {categories.length} categories · {promptsById.size} total prompts
        </p>
      </header>

      <div className="flex-1 flex min-h-0 md:flex-row flex-col">
        <aside className="w-full md:w-60 shrink-0 border-b md:border-b-0 md:border-r border-border bg-muted/30 overflow-y-auto md:max-h-none max-h-[200px]">
          <nav className="flex flex-row md:flex-col flex-wrap p-3 gap-1" aria-label="Categories">
            {categories.map((key) => (
              <Button
                key={key}
                type="button"
                variant={selectedCategory === key ? 'secondary' : 'ghost'}
                size="sm"
                className="w-full md:min-w-0 justify-between font-normal"
                onClick={() => setSelectedCategory(key)}
              >
                <span className="truncate">{formatCategoryLabel(key)}</span>
                {promptTypes && (
                  <Badge variant={selectedCategory === key ? 'default' : 'secondary'} className="ml-2 shrink-0">
                    {promptTypes[key]?.length ?? 0}
                  </Badge>
                )}
              </Button>
            ))}
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto p-6">
          {selectedCategory && (
            <>
              <div className="flex flex-wrap items-center gap-4 mb-4">
                <h2 className="m-0 text-xl font-semibold tracking-tight text-foreground">
                  {formatCategoryLabel(selectedCategory)}
                </h2>
                <div className="relative flex-1 min-w-[200px] max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    type="search"
                    placeholder="Filter prompts…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                    aria-label="Filter prompts"
                  />
                </div>
              </div>

              <p className="m-0 mb-4 text-sm text-muted-foreground">
                {filteredPrompts.length} of {promptsForCategory.length} prompts
              </p>

              <ul className="list-none p-0 m-0 flex flex-col gap-4" aria-label="Prompts">
                {filteredPrompts.map((item) => {
                  const isExpanded = expandedId === item.n;
                  const previewLength = 200;
                  const showExpand = item.prompt.length > previewLength;
                  const displayText = showExpand && !isExpanded
                    ? item.prompt.slice(0, previewLength) + '…'
                    : item.prompt;

                  return (
                    <Card key={item.n}>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 py-3 px-4 border-b border-border bg-muted/50">
                        <span className="font-mono text-xs text-muted-foreground">
                          #{item.n}
                        </span>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => copyPrompt(item.prompt)}
                            title="Copy prompt"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </Button>
                          {showExpand && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setExpandedId(isExpanded ? null : item.n)
                              }
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="h-3.5 w-3.5" />
                                  Collapse
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3.5 w-3.5" />
                                  Expand
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="p-0">
                        <pre className="m-0 p-4 font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words max-h-[40vh] overflow-y-auto">
                          {displayText}
                        </pre>
                      </CardContent>
                    </Card>
                  );
                })}
              </ul>

              {filteredPrompts.length === 0 && (
                <p className="my-8 text-muted-foreground text-base">
                  {search ? 'No prompts match your filter.' : 'No prompts in this category.'}
                </p>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
