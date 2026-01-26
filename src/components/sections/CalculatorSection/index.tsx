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

const isOperator = (token: string) => ['+', '-', '*', '/', 'u-'].includes(token);

const precedence: Record<string, number> = {
    'u-': 3,
    '*': 2,
    '/': 2,
    '+': 1,
    '-': 1
};

const tokenizeExpression = (expression: string) => {
    const tokens: string[] = [];
    let buffer = '';
    for (let i = 0; i < expression.length; i += 1) {
        const char = expression[i];
        if (/[0-9.]/.test(char)) {
            buffer += char;
            continue;
        }
        if (buffer) {
            tokens.push(buffer);
            buffer = '';
        }
        if (/[+\-*/()]/.test(char)) {
            tokens.push(char);
        }
    }
    if (buffer) {
        tokens.push(buffer);
    }
    return tokens;
};

const toRpn = (tokens: string[]) => {
    const output: string[] = [];
    const stack: string[] = [];
    let previousToken: string | null = null;

    tokens.forEach((token) => {
        if (!Number.isNaN(Number(token))) {
            output.push(token);
            previousToken = token;
            return;
        }

        if (token === '(') {
            stack.push(token);
            previousToken = token;
            return;
        }

        if (token === ')') {
            while (stack.length > 0 && stack[stack.length - 1] !== '(') {
                output.push(stack.pop() as string);
            }
            if (stack.length === 0) {
                throw new Error('Mismatched parentheses');
            }
            stack.pop();
            previousToken = token;
            return;
        }

        if (isOperator(token)) {
            const isUnary = token === '-' && (previousToken === null || (previousToken && isOperator(previousToken)) || previousToken === '(');
            const operator = isUnary ? 'u-' : token;
            while (
                stack.length > 0 &&
                isOperator(stack[stack.length - 1]) &&
                precedence[stack[stack.length - 1]] >= precedence[operator]
            ) {
                output.push(stack.pop() as string);
            }
            stack.push(operator);
            previousToken = operator;
        }
    });

    while (stack.length > 0) {
        const op = stack.pop() as string;
        if (op === '(') {
            throw new Error('Mismatched parentheses');
        }
        output.push(op);
    }

    return output;
};

const evaluateRpn = (tokens: string[]) => {
    const stack: number[] = [];
    tokens.forEach((token) => {
        if (!Number.isNaN(Number(token))) {
            stack.push(Number(token));
            return;
        }
        if (token === 'u-') {
            const value = stack.pop();
            if (value === undefined) {
                throw new Error('Invalid expression');
            }
            stack.push(-value);
            return;
        }
        const right = stack.pop();
        const left = stack.pop();
        if (right === undefined || left === undefined) {
            throw new Error('Invalid expression');
        }
        switch (token) {
            case '+':
                stack.push(left + right);
                break;
            case '-':
                stack.push(left - right);
                break;
            case '*':
                stack.push(left * right);
                break;
            case '/':
                if (right === 0) {
                    throw new Error('Division by zero');
                }
                stack.push(left / right);
                break;
            default:
                throw new Error('Invalid operator');
        }
    });
    if (stack.length !== 1 || Number.isNaN(stack[0])) {
        throw new Error('Invalid expression');
    }
    return stack[0];
};

const evaluateExpression = (expression: string) => {
    const sanitized = expression.replace(/[^0-9.+\-*/()]/g, '');
    if (!sanitized.trim()) {
        return '';
    }
    const tokens = tokenizeExpression(sanitized);
    const rpn = toRpn(tokens);
    const result = evaluateRpn(rpn);
    return String(result);
};

export const CalculatorSection: React.FC<Props> = (props) => {
    const { title, subtitle, 'data-sb-field-path': fieldPath } = props;
    const [expression, setExpression] = React.useState('');
    const [result, setResult] = React.useState('');
    const [error, setError] = React.useState('');

    const evaluateAndSetResult = React.useCallback(() => {
        try {
            const evaluated = evaluateExpression(expression);
            setResult(evaluated);
            setExpression(evaluated);
        } catch (err) {
            setError('Expressão inválida');
        }
    }, [expression]);

    const updateExpression = React.useCallback((value: string) => {
        setError('');
        setResult('');
        setExpression((prev) => {
            if (operatorSet.has(value)) {
                const trimmed = prev.trim();
                if (!trimmed) {
                    return value === '-' ? value : prev;
                }
                const lastChar = trimmed[trimmed.length - 1];
                if (operatorSet.has(lastChar)) {
                    return trimmed.slice(0, -1) + value;
                }
            }
            return prev + value;
        });
    }, []);

    const handleButtonClick = (button: { label: string; value?: string; action?: string }) => {
        setError('');
        if (button.action === 'clear') {
            setExpression('');
            setResult('');
            return;
        }
        if (button.action === 'backspace') {
            setExpression((prev) => prev.slice(0, -1));
            setResult('');
            return;
        }
        if (button.action === 'equals') {
            evaluateAndSetResult();
            return;
        }
        if (!button.value) {
            return;
        }
        updateExpression(button.value);
    };

    React.useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key >= '0' && event.key <= '9') {
                updateExpression(event.key);
                return;
            }
            if (event.key === '.' || operatorSet.has(event.key)) {
                updateExpression(event.key);
                return;
            }
            if (event.key === 'Enter' || event.key === '=') {
                evaluateAndSetResult();
                return;
            }
            if (event.key === 'Backspace') {
                setExpression((prev) => prev.slice(0, -1));
                setResult('');
                return;
            }
            if (event.key === 'Escape') {
                setExpression('');
                setResult('');
                return;
            }
            if (event.key === '(' || event.key === ')') {
                updateExpression(event.key);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [evaluateAndSetResult, updateExpression]);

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
                        <MuiTypography variant="body2" sx={{ color: '#52525b', minHeight: 20 }}>
                            {expression || '0'}
                        </MuiTypography>
                        <MuiTypography
                            variant="h4"
                            sx={{ color: error ? '#f87171' : '#f4f4f5', minHeight: 44, wordBreak: 'break-word' }}
                        >
                            {error || result || '0'}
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
