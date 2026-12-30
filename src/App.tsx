import {useEffect, useState} from 'react'
import './App.css'
import {jikanEdge, type UserAnimeListEntry} from "./jikan-edge.ts";
import {useInfiniteQuery} from "@tanstack/react-query";


function App() {

    /**
     * Rate limit: 30/10s, 60/60s. Initial burst of user list + anime details = n / 300 + n / 50.
     * Should be fine to burst it until a list of 1200 encountered - then page load will take 10+s
     * If that becomes a problem, consider grouping the MAL ids in the anime detail query in a way that maximized likelihood as many batches of 50 have no changes (and hit those last)
     *      (that way an insert into slot 0 doesn't invalidate every single batch.) Maybe just numerical order by ID grouped into "we have before" and "new". Burns one now at the cost of all of them next load?
     *      Maybe use insertion order then? Stored in local storage.
     */

        // TODO handle meta & etag for the userlist - per page. map full url to etag
        //      maybe that needs to be in the request function in jikan-edge.ts?
    const userListQuery = useInfiniteQuery({
        queryKey: ['userAnimeList'],
        queryFn: async ({pageParam = 1}) => {
            return await jikanEdge.getUserAnimeList("tvb999", { limit: 300, page: pageParam })
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage/*, allPages*/) => {
            return lastPage?.meta.pagination?.hasNextPage ? lastPage?.meta.pagination?.page + 1 : undefined;
        },
    });
    useEffect(() => {
        if (userListQuery.hasNextPage && !userListQuery.isFetchingNextPage) {
            userListQuery.fetchNextPage();
        }
    }, [userListQuery]);

    const list = userListQuery.data?.pages.flatMap(page => page.data).filter(x => x.status !== "plan to watch");

    const animeDetailsQuery = useInfiniteQuery({
        queryKey: ['animeDetails'],
        queryFn: async ({pageParam = 1}) => {
            return await jikanEdge.getAnime({ids: list?.slice(pageParam - 1, pageParam + 49).map(x => x.malId)})
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage, allPages, lastPageParam) => {
            return lastPageParam + 50 < (list?.length ?? 0) ? lastPageParam + 50 : undefined;
        },
        enabled: !!userListQuery.data && !userListQuery.hasNextPage,
    });
    useEffect(() => {
        if (animeDetailsQuery.isEnabled && animeDetailsQuery.hasNextPage && !animeDetailsQuery.isFetchingNextPage) {
            animeDetailsQuery.fetchNextPage();
        }
    }, [animeDetailsQuery]);


    const details = new Map(animeDetailsQuery.data?.pages.flatMap(page => page.data).map(x => [x.malId, x]));
    console.log("infinite:", list, details);

    /**
     * TODO:
     * Start with list of anime from the list as left column and table out the characters/VAs for each.
     * If click on an anime title, show the characters & VA for that anime as left column, and each row has the
     * other roles that VA has done. "dense" view. "Sparse" view makes every column the same other show, sorted by # overlaps. (lots of side scrolling)
     *
     * On all pages have an EN/JP toggle.
     */

    /**
     * TODO: updatedAt in userlist should indicate priority during background-thread updates of character data
     */

    /**
     * Top level: sort by alpha, rating, or # of overlaps
     */

    return (
    <>
        <h1>Anime List</h1>
        {list?.map(anime => <div key={anime.malId}>
            <figure style={{maxWidth: '150px'}}>
                <img src={anime.imageUrl ?? ""} style={{maxWidth: '80px', maxHeight: '130px'}}/>
                <figcaption style={{fontSize: '.75em'}}>{ details?.get(anime.malId)?.titleEnglish ?? anime.title}</figcaption>
            </figure>
        </div>)}
    </>
    )
}


export default App
