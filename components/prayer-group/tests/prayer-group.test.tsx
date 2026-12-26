import {
  fireEvent,
  RenderResult,
  waitFor,
} from "@testing-library/react-native";
import { View } from "react-native";

import {
  JoinStatus,
  VisibilityLevel,
} from "../../../constants/prayer-group-constants";
import { mountComponent } from "../../../tests/utils/test-utils";
import { SortOrder } from "../../../types/api-response-types";
import { ManagedErrorResponse } from "../../../types/error-handling";
import { PrayerGroupDetails } from "../../../types/prayer-group-types";
import {
  PrayerRequestFilterCriteria,
  PrayerRequestGetResponse,
  PrayerRequestModel,
} from "../../../types/prayer-request-types";
import { PrayerRequestContextProvider } from "../../prayer-request/prayer-request-context";
import { PrayerRequestCardTestIds } from "../../prayer-request/tests/test-ids";
import { PrayerGroupHeaderTestIds } from "../header/tests/test-ids";
import { PrayerGroup } from "../prayer-group";
import { PrayerGroupContextProvider } from "../prayer-group-context";
import { PrayerRequestPlaceholderBodyTestIds } from "../prayer-request-placeholder/tests/test-ids";
import {
  mockPrayerGroupDetails,
  mockPrayerGroupDetails1,
  mockPrayerRequests,
  mockUserData,
} from "./mock-data";

let component: RenderResult;

const mockGetPrayerGroup = jest.fn();
const mockPostPrayerGroupUser = jest.fn();
const mockDeletePrayerGroupUser = jest.fn();
const mockPostPrayerRequestFilter = jest.fn();

const mockUseGlobalPrayerRequestsContext = jest.fn();

jest.mock("@gorhom/bottom-sheet", () => ({
  __esModule: true,
  ...require("@gorhom/bottom-sheet/mock"),
}));

jest.mock("../../../api/get-prayer-group", () => ({
  useGetPrayerGroup: () => () => mockGetPrayerGroup(),
}));

jest.mock("../../../api/post-prayer-group-user", () => ({
  usePostPrayerGroupUser: () => (prayerGroupId: number, userId: number) =>
    mockPostPrayerGroupUser(prayerGroupId, userId),
}));

jest.mock("../../../api/delete-prayer-group-user", () => ({
  useDeletePrayerGroupUser: () => (prayerGroupId: number, userId: number) =>
    mockDeletePrayerGroupUser(prayerGroupId, userId),
}));

jest.mock("../../../hooks/use-api-data", () => ({
  ...jest.requireActual("../../../hooks/use-api-data"),
  useApiDataContext: () => ({ userData: mockUserData, setUserData: jest.fn() }),
}));

jest.mock("../../../api/post-prayer-request-filter", () => ({
  usePostPrayerRequestFilter:
    () => (filterCriteria: PrayerRequestFilterCriteria) =>
      mockPostPrayerRequestFilter(filterCriteria),
}));

jest.mock("../../prayer-request/global-prayer-requests-context", () => ({
  useGlobalPrayerRequestsContext: () => mockUseGlobalPrayerRequestsContext(),
}));

const MockSkeleton = View;

jest.mock("moti/skeleton", () => ({
  Skeleton: ({ children }: React.PropsWithChildren) => (
    <MockSkeleton>{children}</MockSkeleton>
  ),
}));

jest.mock("@expo/vector-icons", () => ({
  Ionicons: "",
  MaterialCommunityIcons: "",
  MaterialIcons: "",
  EvilIcons: "",
  Foundation: "",
}));

const mockUsePathName = jest.fn();

jest.mock("expo-router", () => ({
  ...jest.requireActual("expo-router"),
  usePathname: () => mockUsePathName(),
}));

const mountPrayerGroup = (
  prayerGroupDetails: PrayerGroupDetails,
  useCustomPostPrayerRequestMock: boolean = false,
) => {
  const mockGetResponse: ManagedErrorResponse<PrayerGroupDetails> = {
    isError: false,
    value: prayerGroupDetails,
  };

  const mockPrayerRequestResponse: ManagedErrorResponse<PrayerRequestGetResponse> =
    {
      isError: false,
      value: {
        prayerRequests: [],
        totalCount: 0,
      },
    };

  if (!useCustomPostPrayerRequestMock) {
    mockPostPrayerRequestFilter.mockReturnValue(mockPrayerRequestResponse);
  }

  mockGetPrayerGroup.mockReturnValue(mockGetResponse);

  mockUsePathName.mockReturnValue("/prayergroup/2");

  return mountComponent(
    <PrayerGroupContextProvider>
      <PrayerRequestContextProvider>
        <PrayerGroup prayerGroupId={2} />
      </PrayerRequestContextProvider>
    </PrayerGroupContextProvider>,
  );
};

describe(PrayerGroup, () => {
  afterEach(() => {
    component?.unmount();
    jest.resetAllMocks();
  });

  test("Mount test", async () => {
    mockUseGlobalPrayerRequestsContext.mockReturnValue({
      prayerRequests: {},
      getPrayerRequestFromStore: () => {},
      addPrayerRequestsToStore: () => {},
    });

    component = mountPrayerGroup(mockPrayerGroupDetails);
    await waitFor(() => {
      expect(component).toBeTruthy();
    });
  });

  test("Prayer group banner displays if not null", async () => {
    mockUseGlobalPrayerRequestsContext.mockReturnValue({
      prayerRequests: {},
      getPrayerRequestFromStore: () => {},
      addPrayerRequestsToStore: () => {},
    });

    component = mountPrayerGroup(mockPrayerGroupDetails);
    const prayerGroupBanner = await component.findByTestId(
      PrayerGroupHeaderTestIds.imageBanner,
    );
    expect(prayerGroupBanner).toHaveProp("source", {
      uri: mockPrayerGroupDetails.bannerFile?.fileUrl,
    });
  });

  test("Prayer group banner placeholder displays if banner is null", async () => {
    mockUseGlobalPrayerRequestsContext.mockReturnValue({
      prayerRequests: {},
      getPrayerRequestFromStore: () => {},
      addPrayerRequestsToStore: () => {},
    });

    const prayerGroupDetails: PrayerGroupDetails = {
      ...mockPrayerGroupDetails,
      bannerFile: undefined,
    };

    component = mountPrayerGroup(prayerGroupDetails);
    const bannerPlaceholder = await component.findByTestId(
      PrayerGroupHeaderTestIds.bannerPlaceholder,
    );
    expect(bannerPlaceholder).toBeTruthy();
  });

  test("Correct buttons display if user is a member", async () => {
    mockUseGlobalPrayerRequestsContext.mockReturnValue({
      prayerRequests: {},
      getPrayerRequestFromStore: () => {},
      addPrayerRequestsToStore: () => {},
    });

    component = mountPrayerGroup(mockPrayerGroupDetails);
    const leaveGroupButton = await component.findByTestId(
      PrayerGroupHeaderTestIds.optionsButton,
    );
    const addPrayerRequestButton = await component.findByTestId(
      PrayerGroupHeaderTestIds.addPrayerRequestButton,
    );

    expect(leaveGroupButton).toBeTruthy();
    expect(addPrayerRequestButton).toBeTruthy();
  });

  test("Join prayer group button displays if user is not a member", async () => {
    mockUseGlobalPrayerRequestsContext.mockReturnValue({
      prayerRequests: {},
      getPrayerRequestFromStore: () => {},
      addPrayerRequestsToStore: () => {},
    });

    const prayerGroupDetails: PrayerGroupDetails = {
      ...mockPrayerGroupDetails,
      prayerGroupRole: undefined,
      userJoinStatus: JoinStatus.NotJoined,
    };

    component = mountPrayerGroup(prayerGroupDetails);

    const joinPrayerGroupButton = await component.findByTestId(
      PrayerGroupHeaderTestIds.joinGroupButton,
    );
    const aboutGroupButton = await component.findByTestId(
      PrayerGroupHeaderTestIds.optionsButton,
    );

    expect(joinPrayerGroupButton).toBeTruthy();
    expect(aboutGroupButton).toBeTruthy();
  });

  test("Post prayer group user gets called when the user presses the join button", async () => {
    mockUseGlobalPrayerRequestsContext.mockReturnValue({
      prayerRequests: {},
      getPrayerRequestFromStore: () => {},
      addPrayerRequestsToStore: () => {},
    });

    mockPostPrayerGroupUser.mockReturnValue({ isError: false });

    const prayerGroupDetails: PrayerGroupDetails = {
      ...mockPrayerGroupDetails,
      prayerGroupRole: undefined,
      userJoinStatus: JoinStatus.NotJoined,
    };

    component = mountPrayerGroup(prayerGroupDetails);

    const joinPrayerGroupButton = await component.findByTestId(
      PrayerGroupHeaderTestIds.joinGroupButton,
    );

    fireEvent.press(joinPrayerGroupButton);

    await waitFor(() =>
      expect(mockPostPrayerGroupUser).toHaveBeenCalledWith(2, 1),
    );
  });

  test("Prayer requests for prayer group show up on mount", async () => {
    const mockPrayerRequestFilterResponse: ManagedErrorResponse<PrayerRequestGetResponse> =
      {
        isError: false,
        value: {
          prayerRequests: mockPrayerRequests,
          totalCount: 3,
          pageIndex: 0,
          numberOfPages: 2,
        },
      };

    let prayerRequestFilterCriteria: PrayerRequestFilterCriteria = {
      sortConfig: {
        sortField: "createdDate",
        sortDirection: SortOrder.Descending,
      },
    };

    const mockPrayerRequestMap: Record<number, PrayerRequestModel> = {};

    mockPrayerRequests.forEach((prayerRequest) => {
      mockPrayerRequestMap[prayerRequest.prayerRequestId!] = prayerRequest;
    });

    mockUseGlobalPrayerRequestsContext.mockReturnValue({
      prayerRequests: {},
      getPrayerRequestFromStore: (prayerRequestId: number) => {
        return mockPrayerRequestMap[prayerRequestId];
      },
      addPrayerRequestsToStore: () => {},
    });

    mockPostPrayerRequestFilter.mockImplementation(
      (filterCriteria: PrayerRequestFilterCriteria) => {
        prayerRequestFilterCriteria = filterCriteria;
        return mockPrayerRequestFilterResponse;
      },
    );

    component = mountPrayerGroup(mockPrayerGroupDetails1, true);

    const prayerRequest = await component.findByTestId(
      `${PrayerRequestCardTestIds.requestTitle}-${9}`,
    );

    expect(prayerRequest).toBeTruthy();
    expect(prayerRequestFilterCriteria?.pageIndex).toBe(0);
    expect(prayerRequestFilterCriteria?.prayerGroupIds).toStrictEqual([2]);
  });

  test("Submit join request button shows up when the user is not joined on a private prayer group", async () => {
    mockUseGlobalPrayerRequestsContext.mockReturnValue({
      prayerRequests: {},
      getPrayerRequestFromStore: () => {},
      addPrayerRequestsToStore: () => {},
    });

    const prayerGroupDetails: PrayerGroupDetails = {
      ...mockPrayerGroupDetails,
      userJoinStatus: JoinStatus.NotJoined,
      visibilityLevel: VisibilityLevel.Private,
    };

    component = mountPrayerGroup(prayerGroupDetails);

    const joinRequestPlaceholder = await component.findByTestId(
      PrayerRequestPlaceholderBodyTestIds.submitJoinRequestButton,
    );

    expect(joinRequestPlaceholder).toBeTruthy();
    expect(mockPostPrayerRequestFilter).not.toHaveBeenCalled();
  });
});
