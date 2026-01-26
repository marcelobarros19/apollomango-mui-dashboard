import * as React from 'react';
import type * as types from 'types';

import MuiBox from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import MuiGrid from '@mui/material/Grid';
import MuiPaper from '@mui/material/Paper';
import MuiStack from '@mui/material/Stack';
import MuiTypography from '@mui/material/Typography';

export type Props = types.CalculatorSection & types.StackbitFieldPath;

const operatorSet = new Set(['+', '-', '*', '/']);

const buttons = [
    { label: 'C', action: 'clear' },
    { label: '⌫', action: 'backspace' },
    { label: '÷', value: '/' },
    { label: '×', value: '*' },
    { label: '7', value: '7' },
    { label: '8', value: '8' },
    { label: '9', value: '9' },
    { label: '-', value: '-' },
    { label: '4', value: '4' },
    { label: '5', value: '5' },
    { label: '6', value: '6' },
    { label: '+', value: '+' },
    { label: '1', value: '1' },
    { label: '2', value: '2' },
    { label: '3', value: '3' },
    { label: '=', action: 'equals' },
    { label: '0', value: '0' },
    { label: '.', value: '.' }
];

const sanitizeExpression = (expression: string) => expression.replace(/[^0-9.+\-*/()]/g, '');

const evaluateExpression = (expression: string) => {
    const sanitized = sanitizeExpression(expression);
    if (!sanitized.trim()) {
        return '';
    }
    const result = Function(`"use strict"; return (${sanitized});`)();
    return String(result);
};

export const CalculatorSection: React.FC<Props> = (props) => {
    const { title, subtitle, 'data-sb-field-path': fieldPath } = props;
    const [expression, setExpression] = React.useState('');
    const [error, setError] = React.useState('');

    const handleButtonClick = (button: { label: string; value?: string; action?: string }) => {
        setError('');
        if (button.action === 'clear') {
            setExpression('');
            return;
        }
        if (button.action === 'backspace') {
            setExpression((prev) => prev.slice(0, -1));
            return;
        }
        if (button.action === 'equals') {
            try {
                const result = evaluateExpression(expression);
                setExpression(result);
            } catch (err) {
                setError('Expressão inválida');
            }
            return;
        }
        if (!button.value) {
            return;
        }
        setExpression((prev) => {
            if (operatorSet.has(button.value)) {
                const trimmed = prev.trim();
                if (!trimmed) {
                    return button.value === '-' ? button.value : prev;
                }
                const lastChar = trimmed[trimmed.length - 1];
                if (operatorSet.has(lastChar)) {
                    return trimmed.slice(0, -1) + button.value;
                }
            }
            return prev + button.value;
        });
    };

    return (
        <MuiBox sx={{ py: { xs: 6, sm: 10 } }} data-sb-field-path={fieldPath}>
            <MuiStack spacing={2} sx={{ mb: 4, textAlign: 'center' }}>
                {title && (
                    <MuiTypography component="h2" variant="h3" sx={{ color: '#f4f4f5' }} data-sb-field-path=".title">
                        {title}
                    </MuiTypography>
                )}
                {subtitle && (
                    <MuiTypography component="p" variant="subtitle1" sx={{ color: '#a1a1aa' }} data-sb-field-path=".subtitle">
                        {subtitle}
                    </MuiTypography>
                )}
            </MuiStack>
            <MuiBox
                sx={{
                    backgroundColor: '#0f0f11',
                    borderRadius: 4,
                    px: { xs: 2, sm: 4 },
                    py: { xs: 3, sm: 5 },
                    maxWidth: 420,
                    mx: 'auto',
                    boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
                    border: '1px solid #222225'
                }}
            >
                <MuiPaper
                    elevation={0}
                    sx={{
                        backgroundColor: '#18181b',
                        borderRadius: 3,
                        px: 2,
                        py: 2,
                        mb: 3,
                        border: '1px solid #27272a'
                    }}
                >
                    <MuiStack spacing={1}>
                        <MuiTypography
                            variant="caption"
                            sx={{ color: '#71717a', textTransform: 'uppercase', letterSpacing: 1 }}
                        >
                            Resultado
                        </MuiTypography>
                        <MuiTypography
                            variant="h4"
                            sx={{ color: error ? '#f87171' : '#f4f4f5', minHeight: 44, wordBreak: 'break-word' }}
                        >
                            {error || expression || '0'}
                        </MuiTypography>
                    </MuiStack>
                </MuiPaper>
                <MuiGrid container spacing={1.5}>
                    {buttons.map((button, index) => {
                        const isOperator = button.value && operatorSet.has(button.value);
                        const isEquals = button.action === 'equals';
                        return (
                            <MuiGrid item xs={button.label === '0' ? 6 : 3} key={`${button.label}-${index}`}>
                                <MuiButton
                                    fullWidth
                                    onClick={() => handleButtonClick(button)}
                                    sx={{
                                        borderRadius: 2.5,
                                        py: 1.5,
                                        fontWeight: 600,
                                        textTransform: 'none',
                                        backgroundColor: isEquals
                                            ? '#2563eb'
                                            : isOperator
                                              ? '#1f2937'
                                              : '#1f1f22',
                                        color: '#f4f4f5',
                                        border: '1px solid #2a2a2e',
                                        '&:hover': {
                                            backgroundColor: isEquals
                                                ? '#1d4ed8'
                                                : isOperator
                                                  ? '#27272a'
                                                  : '#262629'
                                        }
                                    }}
                                >
                                    {button.label}
                                </MuiButton>
                            </MuiGrid>
                        );
                    })}
                </MuiGrid>
            </MuiBox>
        </MuiBox>
    );
};
