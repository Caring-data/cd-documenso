import React, { createContext, startTransition, useContext, useEffect, useState } from 'react';

import { getEmbedOptions } from '../../utils/get-embed-options';

type EmbedOptionsContextValue = {
  isSystem: boolean;
  showResidentFields: boolean;
};

const EmbedOptionsContext = createContext<EmbedOptionsContextValue>({
  isSystem: false,
  showResidentFields: true,
});

export const useEmbedOptions = () => useContext(EmbedOptionsContext);

const RESIDENT_MODULES = ['resident', 'residents'];

const allowsResidentFields = (modules: unknown): boolean => {
  if (!Array.isArray(modules) || modules.length === 0) {
    return true;
  }

  return modules.some(
    (module) => typeof module === 'string' && RESIDENT_MODULES.includes(module.toLowerCase()),
  );
};

type EmbedOptionsProviderProps = {
  children: React.ReactNode;
};

export const EmbedOptionsProvider = ({ children }: EmbedOptionsProviderProps) => {
  const [isSystem, setIsSystem] = useState(false);
  const [showResidentFields, setShowResidentFields] = useState(true);

  useEffect(() => {
    const options = getEmbedOptions();
    startTransition(() => {
      setIsSystem(options.isSystem === true);
      setShowResidentFields(allowsResidentFields(options.modules));
    });
  }, []);

  return (
    <EmbedOptionsContext.Provider value={{ isSystem, showResidentFields }}>
      {children}
    </EmbedOptionsContext.Provider>
  );
};
