import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "./use-toast";
import { useTranslation } from "react-i18next";

export const useMutationHooks = (fnCallback, options = {}) => {
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    const { onSuccess, onError, successMessage, errorMessage, showToast, invalidateQueries = null, ...restOptions } = options;

    const getMessage = (res) => {
        const msg = res?.message || res?.data?.message || successMessage;
        return typeof msg === 'string' ? msg : t("common.success");
    };

    const getErrorMessage = (error) => {
        const data = error?.response?.data;
        const msg = data?.error || data?.message || data?.data?.message || errorMessage;
        return typeof msg === 'string' ? msg : t("common.error");
    };

    const defaultOnSuccess = (res) => {
        if (showToast) {
            toast({
                title: getMessage(res),
                description: "",
                variant: "default",
            });
        }

        if (invalidateQueries) {
            if (Array.isArray(invalidateQueries)) {
                invalidateQueries.forEach((key) => {
                    queryClient.invalidateQueries({ queryKey: [key], exact: false });
                });
            } else {
                queryClient.invalidateQueries({ queryKey: [invalidateQueries], exact: false });
            }
        }

        if (onSuccess) onSuccess(res);
    };

    const defaultOnError = (error) => {
        if (showToast) {
            toast({
                title: getErrorMessage(error),
                description: "",
                variant: "destructive",
            });
        }
        if (onError) onError(error);
    };

    const mutation = useMutation({
        mutationFn: fnCallback,
        onSuccess: defaultOnSuccess,
        onError: defaultOnError,
        ...restOptions,
    });

    return mutation;
};
