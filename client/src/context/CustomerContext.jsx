import { createContext, useContext, useState } from 'react';

const CustomerContext = createContext(null);

export function CustomerProvider({ children }) {
  const [activeCustomer, setActiveCustomer] = useState(null);

  return (
    <CustomerContext.Provider value={{ activeCustomer, setActiveCustomer }}>
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  return useContext(CustomerContext);
}
