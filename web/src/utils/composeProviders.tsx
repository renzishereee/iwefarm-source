export function composeProviders(...providers) {
    return providers.reduce(
        (AccumulatedProviders, CurrentProvider) =>
            ({ children }) =>
                (
                    <AccumulatedProviders>
                        <CurrentProvider>{children}</CurrentProvider>
                    </AccumulatedProviders>
                ),
        ({ children }) => <>{children}</>
    );
}
