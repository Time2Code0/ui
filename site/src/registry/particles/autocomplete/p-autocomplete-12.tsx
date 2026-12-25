"use client";

import type { ReactNode } from "react";

import { useEffect, useState } from "react";

import {
  Autocomplete,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
  AutocompleteStatus,
  useAutocompleteFilter,
} from "@/registry/ui/autocomplete";
import { Spinner } from "@/registry/ui/loading";

interface Movie {
  id: string;
  title: string;
  year: number;
}

const top100Movies: Movie[] = [
  { id: "1", title: "The Shawshank Redemption", year: 1994 },
  { id: "2", title: "The Godfather", year: 1972 },
  { id: "3", title: "The Dark Knight", year: 2008 },
  { id: "4", title: "The Godfather Part II", year: 1974 },
  { id: "5", title: "12 Angry Men", year: 1957 },
  { id: "8", title: "Pulp Fiction", year: 1994 },
  { id: "11", title: "Forrest Gump", year: 1994 },
  { id: "14", title: "Inception", year: 2010 },
];

async function searchMovies(
  query: string,
  filter: (item: string, query: string) => boolean
) {
  const response = Promise.withResolvers<null>();
  setTimeout(response.resolve, Math.random() * 500 + 100, null);
  await response.promise;

  if (Math.random() < 0.01 || query === "will_error") {
    throw new Error("Network error");
  }

  return top100Movies.filter(
    (movie) =>
      filter(movie.title, query) || filter(movie.year.toString(), query)
  );
}

interface MovieResponse {
  error: string | null;
  movies: Movie[];
  query: string;
}

const NO_RESPONSE: MovieResponse = { error: null, movies: [], query: "" };

export function Particle() {
  const [searchValue, setSearchValue] = useState("");
  const [response, setResponse] = useState<MovieResponse>(NO_RESPONSE);

  const { contains } = useAutocompleteFilter({ sensitivity: "base" });

  const isLoading = searchValue !== response.query;
  const { error, movies: searchResults } = response;

  useEffect(() => {
    let ignore = false;

    const search = async () => {
      let next: MovieResponse;

      try {
        const movies = await searchMovies(searchValue, contains);
        next = { error: null, movies, query: searchValue };
      } catch {
        next = {
          error: "Failed to fetch movies. Please try again.",
          movies: [],
          query: searchValue,
        };
      }

      if (!ignore) {
        setResponse(next);
      }
    };

    const timeout = searchValue
      ? setTimeout(() => {
          void search();
        }, 300)
      : undefined;

    return () => {
      clearTimeout(timeout);
      ignore = true;
    };
  }, [searchValue, contains]);

  let status: ReactNode = `${searchResults.length} result${searchResults.length === 1 ? "" : "s"} found`;

  if (isLoading) {
    status = (
      <span className="flex items-center justify-between gap-2 text-foreground-muted">
        Searching…
        <Spinner className="size-4.5 sm:size-4" />
      </span>
    );
  } else if (error !== null && error !== "") {
    status = (
      <span className="text-sm font-normal text-destructive">{error}</span>
    );
  } else if (searchResults.length === 0 && searchValue) {
    status = (
      <span className="text-sm font-normal text-foreground-muted">
        Movie or year &ldquo;{searchValue}&rdquo; does not exist in the Top 100
        IMDb movies
      </span>
    );
  }

  const shouldRenderPopup = searchValue !== "";

  return (
    <Autocomplete
      filter={null}
      items={searchResults}
      itemToStringValue={(item: Movie) => item.title}
      onValueChange={setSearchValue}
      value={searchValue}
    >
      <AutocompleteInput placeholder="e.g. Pulp Fiction or 1994" />
      {shouldRenderPopup && (
        <AutocompletePopup aria-busy={isLoading || undefined}>
          <AutocompleteStatus>{status}</AutocompleteStatus>
          <AutocompleteList>
            {(movie: Movie) => (
              <AutocompleteItem key={movie.id} value={movie}>
                <div className="flex w-full flex-col gap-1">
                  <div className="font-medium">{movie.title}</div>
                  <div className="text-xs text-foreground-muted">
                    {movie.year}
                  </div>
                </div>
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompletePopup>
      )}
    </Autocomplete>
  );
}
