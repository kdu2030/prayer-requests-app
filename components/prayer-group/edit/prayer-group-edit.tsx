import { Formik } from "formik";
import * as React from "react";
import { View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { HelperText } from "react-native-paper";
import { Text } from "react-native-paper";

import { TEXT_INPUT_MAX_LENGTH } from "../../../constants/input-constants";
import { PrayerGroupRole } from "../../../constants/prayer-group-constants";
import { useI18N } from "../../../hooks/use-i18n";
import { CultureCode } from "../../../types/languages";
import { DismissButton } from "../../inputs/dismiss-button";
import { FormikSelect } from "../../inputs/formik-select";
import { TextInput } from "../../inputs/text-input";
import { GroupPreview } from "../../layouts/group-preview";
import { SelectedImageCard } from "../../layouts/selected-image-card";
import { PrayerGroupPermissionError } from "../error-screens/user-permission-error";
import { usePrayerGroupContext } from "../prayer-group-context";
import { PrayerGroupContentContainer } from "../section-header/prayer-group-content-container";
import { prayerGroupDetailsValidationSchema } from "./prayer-group-details-validation-schema";
import { PrayerGroupEditTestIds } from "./tests/test-ids";
import { usePrayerGroupEdit } from "./use-prayer-group-edit";

export const PrayerGroupEdit: React.FC = () => {
  const { translate, i18n } = useI18N();
  const { prayerGroupDetails } = usePrayerGroupContext();

  const {
    formikRef,
    selectImage,
    clearField,
    isLoading,
    savePrayerGroupEdit,
    visibilityOptions,
  } = usePrayerGroupEdit();

  if (prayerGroupDetails?.prayerGroupRole !== PrayerGroupRole.Admin) {
    return <PrayerGroupPermissionError />;
  }

  return (
    <>
      <PrayerGroupContentContainer
        title={translate("prayerGroup.edit.header", {
          groupName: prayerGroupDetails?.groupName,
        })}
      >
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
        >
          <View className="p-4">
            <Formik
              initialValues={prayerGroupDetails ?? {}}
              validationSchema={prayerGroupDetailsValidationSchema(
                translate,
                i18n.language as CultureCode,
              )}
              onSubmit={savePrayerGroupEdit}
              validateOnBlur
              validateOnChange={false}
              innerRef={formikRef}
            >
              {({ values, errors, submitForm }) => (
                <>
                  <DismissButton
                    mode="contained"
                    className="self-end"
                    loading={isLoading}
                    onPress={submitForm}
                    testID={PrayerGroupEditTestIds.saveButton}
                  >
                    {translate("common.actions.save")}
                  </DismissButton>

                  <Text className="mb-3 font-bold" variant="bodyLarge">
                    {translate("common.actions.preview")}
                  </Text>

                  <GroupPreview
                    profilePictureUri={values?.avatarFile?.fileUrl}
                    bannerUri={values?.bannerFile?.fileUrl}
                    groupName={values?.groupName ?? ""}
                    description={values?.description ?? ""}
                    bannerTestID={PrayerGroupEditTestIds.groupPreviewBanner}
                    groupNameTestID={PrayerGroupEditTestIds.groupPreviewName}
                    descriptionTestID={
                      PrayerGroupEditTestIds.groupPreviewDescription
                    }
                  />

                  <Text className="mt-5 font-bold" variant="bodyLarge">
                    {translate("prayerGroup.options.about")}
                  </Text>

                  <TextInput
                    name="groupName"
                    className="mt-3"
                    label={translate(
                      "createPrayerGroup.groupNameDescription.groupName",
                    )}
                    maxLength={TEXT_INPUT_MAX_LENGTH}
                    required
                    testID={PrayerGroupEditTestIds.groupNameInput}
                  />

                  <TextInput
                    name="description"
                    className="mt-5"
                    label={translate(
                      "createPrayerGroup.groupNameDescription.description",
                    )}
                    multiline
                    contentStyle={{ minHeight: 120 }}
                    required
                    testID={PrayerGroupEditTestIds.descriptionInput}
                  />

                  <TextInput
                    name="rules"
                    className="mt-5"
                    label={translate("createPrayerGroup.rules.label")}
                    multiline
                    contentStyle={{ minHeight: 120 }}
                  />

                  <FormikSelect
                    mode="flat"
                    containerClassName="mt-5"
                    name="visibilityLevel"
                    options={visibilityOptions}
                    label={translate("createPrayerGroup.visibilityLevel.label")}
                    required
                  />

                  <Text variant="bodyLarge" className="mt-5 font-bold">
                    {translate("prayerGroup.edit.images")}
                  </Text>

                  <View className="flex flex-row items-center mt-5">
                    <Text variant="bodyLarge" className="w-1/2">
                      {translate("createPrayerGroup.groupImageColorStep.image")}
                    </Text>
                    <DismissButton
                      mode="outlined"
                      className="w-1/2"
                      onPress={() => selectImage("avatarFile", [1, 1])}
                    >
                      {translate(
                        "createPrayerGroup.groupImageColorStep.selectImage",
                      )}
                    </DismissButton>
                  </View>

                  {values.avatarFile && (
                    <>
                      <SelectedImageCard
                        onRemoveImage={() => clearField("avatarFile")}
                        fileName={values.avatarFile.fileName ?? ""}
                      />
                      {errors.avatarFile && (
                        <HelperText type="error">
                          {errors.avatarFile}
                        </HelperText>
                      )}
                    </>
                  )}

                  <View className="flex flex-row items-center mt-6">
                    <Text variant="bodyLarge" className="w-1/2">
                      {translate(
                        "createPrayerGroup.groupImageColorStep.banner",
                      )}
                    </Text>
                    <DismissButton
                      mode="outlined"
                      className="w-1/2"
                      onPress={() => selectImage("bannerFile", [10, 3])}
                    >
                      {translate(
                        "createPrayerGroup.groupImageColorStep.selectImage",
                      )}
                    </DismissButton>
                  </View>

                  {values.bannerFile && (
                    <>
                      <SelectedImageCard
                        onRemoveImage={() => clearField("bannerFile")}
                        fileName={values.bannerFile.fileName ?? ""}
                      />
                      {errors.bannerFile && (
                        <HelperText type="error">
                          {errors.bannerFile}
                        </HelperText>
                      )}
                    </>
                  )}
                </>
              )}
            </Formik>
          </View>
        </ScrollView>
      </PrayerGroupContentContainer>
    </>
  );
};
