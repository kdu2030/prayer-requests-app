import { compact } from "lodash";
import * as React from "react";

import { usePostPrayerRequestFilter } from "../../api/post-prayer-request-filter";
import { useI18N } from "../../hooks/use-i18n";
import { LoadStatus } from "../../types/api-response-types";
import {
  PrayerRequestFilterCriteria,
  PrayerRequestMetadata,
} from "../../types/prayer-request-types";
import {
  DEFAULT_PRAYER_REQUEST_FILTERS,
  DEFAULT_PRAYER_REQUEST_METADATA,
} from "../prayer-group/prayer-group-constants";
import { useToasterContext } from "../toasters/toaster-context";
import { useGlobalPrayerRequestsContext } from "./global-prayer-requests-context";

export type PrayerRequestContextType = {
  prayerRequestFilters: PrayerRequestFilterCriteria;
  setPrayerRequestFilters: React.Dispatch<
    React.SetStateAction<PrayerRequestFilterCriteria>
  >;
  prayerRequestIds: number[];
  setPrayerRequestIds: React.Dispatch<React.SetStateAction<number[]>>;
  prayerRequestMetadata: PrayerRequestMetadata;
  setPrayerRequestMetadata: React.Dispatch<
    React.SetStateAction<PrayerRequestMetadata>
  >;
  prayerRequestLoadStatus: LoadStatus;
  setPrayerRequestLoadStatus: React.Dispatch<React.SetStateAction<LoadStatus>>;
  nextPrayerRequestsLoadStatus: LoadStatus;
  setNextPrayerRequestsLoadStatus: React.Dispatch<
    React.SetStateAction<LoadStatus>
  >;
  cleanupPrayerRequests: () => void;
  loadNextPrayerRequestsForGroup: (
    prayerGroupId: number,
    showCompleteSpinner: boolean,
    customFilters?: PrayerRequestFilterCriteria,
  ) => Promise<void>;
  numNotLoadedRequests: number;
  refreshPrayerRequestsForGroup: (prayerGroupId: number) => Promise<void>;
};

const PrayerRequestContext = React.createContext<PrayerRequestContextType>({
  prayerRequestFilters: DEFAULT_PRAYER_REQUEST_FILTERS,
  setPrayerRequestFilters: () => {},
  prayerRequestIds: [],
  setPrayerRequestIds: () => {},
  prayerRequestMetadata: DEFAULT_PRAYER_REQUEST_METADATA,
  setPrayerRequestMetadata: () => {},
  prayerRequestLoadStatus: LoadStatus.NotStarted,
  setPrayerRequestLoadStatus: () => {},
  nextPrayerRequestsLoadStatus: LoadStatus.NotStarted,
  setNextPrayerRequestsLoadStatus: () => {},
  cleanupPrayerRequests: () => {},
  loadNextPrayerRequestsForGroup: async () => {},
  numNotLoadedRequests: 0,
  refreshPrayerRequestsForGroup: async () => {},
});

type Props = {
  children: React.ReactNode;
};

export const PrayerRequestContextProvider: React.FC<Props> = ({ children }) => {
  const [prayerRequestFilters, setPrayerRequestFilters] =
    React.useState<PrayerRequestFilterCriteria>(DEFAULT_PRAYER_REQUEST_FILTERS);

  const [prayerRequestIds, setPrayerRequestIds] = React.useState<number[]>([]);

  const { addPrayerRequestsToStore } = useGlobalPrayerRequestsContext();

  const [prayerRequestMetadata, setPrayerRequestMetadata] =
    React.useState<PrayerRequestMetadata>(DEFAULT_PRAYER_REQUEST_METADATA);
  const [prayerRequestLoadStatus, setPrayerRequestLoadStatus] =
    React.useState<LoadStatus>(LoadStatus.NotStarted);
  const [nextPrayerRequestsLoadStatus, setNextPrayerRequestsLoadStatus] =
    React.useState<LoadStatus>(LoadStatus.NotStarted);

  const { translate } = useI18N();

  const { openToaster } = useToasterContext();

  const postPrayerRequestFilter = usePostPrayerRequestFilter();

  const prayerRequestFiltersRef =
    React.useRef<PrayerRequestFilterCriteria>(prayerRequestFilters);
  prayerRequestFiltersRef.current = prayerRequestFilters;

  const cleanupPrayerRequests = React.useCallback(async () => {
    setPrayerRequestFilters(DEFAULT_PRAYER_REQUEST_FILTERS);
    setPrayerRequestIds([]);
    setPrayerRequestMetadata(DEFAULT_PRAYER_REQUEST_METADATA);

    setPrayerRequestLoadStatus(LoadStatus.NotStarted);
    setNextPrayerRequestsLoadStatus(LoadStatus.NotStarted);
  }, []);

  const loadNextPrayerRequestsForGroup = React.useCallback(
    async (
      prayerGroupId: number,
      showCompleteSpinner: boolean,
      customFilters?: PrayerRequestFilterCriteria,
    ) => {
      const setLoadStatus = showCompleteSpinner
        ? setPrayerRequestLoadStatus
        : setNextPrayerRequestsLoadStatus;

      const filters = customFilters ?? prayerRequestFiltersRef.current;

      setLoadStatus(LoadStatus.Loading);

      const response = await postPrayerRequestFilter({
        ...filters,
        prayerGroupIds: [prayerGroupId],
      });

      if (response.isError && showCompleteSpinner) {
        setLoadStatus(LoadStatus.Error);
        setPrayerRequestIds([]);
        return;
      } else if (response.isError) {
        setLoadStatus(LoadStatus.Error);
        openToaster({
          message: translate("prayerRequest.loading.failure"),
          variant: "error",
        });
        return;
      }

      const newPrayerRequests = response.value.prayerRequests ?? [];

      setPrayerRequestMetadata((currentMetadata) => ({
        pageIndex: response.value.pageIndex,
        numberOfPages: response.value.numberOfPages,
        totalCount: response.value.totalCount,
        prayerRequestsLoaded:
          (currentMetadata.prayerRequestsLoaded ?? 0) +
          newPrayerRequests.length,
      }));

      setLoadStatus(LoadStatus.Success);

      if (newPrayerRequests.length < 1) {
        return;
      }

      addPrayerRequestsToStore(newPrayerRequests);

      // Since prayer requests can be infinitely scrolled
      // We don't want to get rid of the current existing prayer requests unless group ID changes.
      setPrayerRequestIds((existingPrayerRequestIds) => {
        const loadedPrayerRequestIds = newPrayerRequests.reduce(
          (prayerRequestIds: number[], prayerRequest) => {
            if (!prayerRequest.prayerRequestId) {
              return prayerRequestIds;
            }

            return prayerRequestIds.concat(prayerRequest.prayerRequestId);
          },
          [],
        );

        return existingPrayerRequestIds.concat(loadedPrayerRequestIds);
      });
    },
    [addPrayerRequestsToStore, openToaster, postPrayerRequestFilter, translate],
  );

  const refreshPrayerRequestsForGroup = React.useCallback(
    async (prayerGroupId: number) => {
      const filters: PrayerRequestFilterCriteria = {
        ...prayerRequestFiltersRef.current,
        pageIndex: 0,
        pageSize: DEFAULT_PRAYER_REQUEST_FILTERS.pageSize,
        prayerGroupIds: [prayerGroupId],
      };

      const response = await postPrayerRequestFilter(filters);

      if (response.isError) {
        openToaster({
          message: translate("toaster.prayerRequestsRefresh.failure"),
          variant: "error",
        });

        return;
      }

      const newPrayerRequests = response.value.prayerRequests ?? [];

      setPrayerRequestFilters(filters);

      setPrayerRequestMetadata({
        numberOfPages: response.value.numberOfPages,
        totalCount: response.value.totalCount,
        prayerRequestsLoaded: newPrayerRequests.length,
      });

      setPrayerRequestLoadStatus(LoadStatus.Success);

      if (!response.value.prayerRequests) {
        return;
      }

      const prayerRequestIds = compact(
        response.value.prayerRequests.map(
          (prayerRequest) => prayerRequest.prayerRequestId,
        ),
      );

      setPrayerRequestIds(prayerRequestIds);
      addPrayerRequestsToStore(response.value.prayerRequests);
    },
    [addPrayerRequestsToStore, openToaster, postPrayerRequestFilter, translate],
  );

  const numNotLoadedRequests = React.useMemo(() => {
    return (
      (prayerRequestMetadata.totalCount ?? 0) -
      (prayerRequestMetadata.prayerRequestsLoaded ?? 0)
    );
  }, [
    prayerRequestMetadata.prayerRequestsLoaded,
    prayerRequestMetadata.totalCount,
  ]);

  return (
    <PrayerRequestContext.Provider
      value={{
        prayerRequestFilters,
        setPrayerRequestFilters,
        prayerRequestIds,
        setPrayerRequestIds,
        prayerRequestMetadata,
        setPrayerRequestMetadata,
        prayerRequestLoadStatus,
        setPrayerRequestLoadStatus,
        nextPrayerRequestsLoadStatus,
        setNextPrayerRequestsLoadStatus,
        cleanupPrayerRequests,
        loadNextPrayerRequestsForGroup,
        numNotLoadedRequests,
        refreshPrayerRequestsForGroup,
      }}
    >
      {children}
    </PrayerRequestContext.Provider>
  );
};

export const usePrayerRequestContext = () =>
  React.useContext(PrayerRequestContext);
